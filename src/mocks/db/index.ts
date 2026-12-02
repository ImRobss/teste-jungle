import {
  NFT_UPDATED,
  ORDER_UPDATED,
  WALLET_TYPE_LABELS,
  type Cart,
  type ConnectWalletRequest,
  type CreateOrderRequest,
  type LineRef,
  type Network,
  type Nft,
  type NftSummary,
  type NftUpdatedEvent,
  type Order,
  type OrderUpdatedEvent,
  type Profile,
  type Quote,
  type QuoteIssue,
  type QuoteStaleDetails,
  type UpdateWalletRequest,
  type User,
  type Wallet,
  type WalletConnection,
} from '@/shared/contracts'
import { add, compare, percentOf, subFloor, sum, times } from '@/shared/money'

import { couponFixtures, networkFees } from '../fixtures/users'
import type { DbNft } from '../fixtures/nfts'
import { hashPassword, randomHex, randomId, randomSalt } from '../lib/crypto'
import { MockHttpError, notFound } from './errors'
import { createSeedState, STORAGE_KEY, type DbOrder, type DbState, type DbUser } from './state'

export type MockEvent =
  { kind: 'nft'; event: NftUpdatedEvent } | { kind: 'order'; event: OrderUpdatedEvent }

type Listener = (e: MockEvent) => void

const SESSION_TTL_MS = 2 * 60 * 60 * 1000
const QUOTE_TTL_MS = 5 * 60 * 1000
const SETTLE_DELAY_MS = 2500
const MAX_QUOTES = 200

const EXPLORERS: Record<Network, string> = {
  ethereum: 'https://etherscan.io/tx/',
  polygon: 'https://polygonscan.com/tx/',
  solana: 'https://solscan.io/tx/',
}

let state: DbState | null = null
const listeners = new Set<Listener>()
const settleTimers = new Map<string, ReturnType<typeof setTimeout>>()

function s(): DbState {
  if (!state) throw new Error('Mock db not initialised; call db.init() first')
  return state
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s()))
  } catch {
    // Storage full or blocked: the in-memory state still works for this session.
  }
}

function emit(e: MockEvent) {
  for (const l of listeners) l(e)
}

const nowIso = () => new Date().toISOString()

// ---------------------------------------------------------------------------
// Mapping db records → public contracts
// ---------------------------------------------------------------------------

export function toNft(n: DbNft): Nft {
  const { featured: _f, isNew: _n, trendingScore: _t, ...nft } = n
  return nft
}

export function toSummary(n: DbNft): NftSummary {
  return {
    id: n.id,
    name: n.name,
    tokenId: n.tokenId,
    collection: n.collection,
    network: n.network,
    image: n.image,
    price: n.price,
    compareAtPrice: n.compareAtPrice,
    rare: n.rare,
    available: n.available,
    listedAt: n.listedAt,
    version: n.version,
  }
}

export function toUser(u: DbUser): User {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    email: u.email,
    avatarUrl: u.avatarUrl,
  }
}

function nftEvent(n: DbNft): NftUpdatedEvent {
  return {
    eventId: randomId('evt'),
    type: NFT_UPDATED,
    resource: { type: 'nft', id: n.id },
    version: n.version,
    emittedAt: nowIso(),
    data: {
      name: n.name,
      price: n.price,
      compareAtPrice: n.compareAtPrice,
      available: n.available,
      editions: n.editions.map((e) => ({ id: e.id, available: e.available })),
    },
  }
}

function orderEvent(o: DbOrder): OrderUpdatedEvent {
  return {
    eventId: randomId('evt'),
    type: ORDER_UPDATED,
    resource: { type: 'order', id: o.order.id },
    version: o.order.version,
    emittedAt: nowIso(),
    userId: o.userId,
    data: {
      status: o.order.status,
      txHash: o.order.txHash,
      explorerUrl: o.order.explorerUrl,
      rejectionReason: o.order.rejectionReason,
    },
  }
}

function findNft(id: string): DbNft {
  const n = s().nfts.find((x) => x.id === id)
  if (!n) throw notFound('NFT')
  return n
}

function findUser(id: string): DbUser {
  const u = s().users.find((x) => x.id === id)
  if (!u) throw notFound('Usuário')
  return u
}

function limitFor(n: DbNft, editionId: string): { available: number; max: number; label: string } {
  const edition = n.editions.find((e) => e.id === editionId)
  if (!edition) throw notFound('Edição')
  return {
    available: edition.available,
    max: Math.min(edition.available, n.maxPerOrder),
    label: edition.label,
  }
}

// ---------------------------------------------------------------------------
// Orders settlement (simulated payment)
// ---------------------------------------------------------------------------

function scheduleSettlement(o: DbOrder) {
  const existing = settleTimers.get(o.order.id)
  if (existing) clearTimeout(existing)
  if (o.order.status !== 'pending' || o.settleAt === null || o.outcome === 'hang') return
  const wait = Math.max(0, o.settleAt - Date.now())
  settleTimers.set(
    o.order.id,
    setTimeout(() => {
      settleTimers.delete(o.order.id)
      settleOrder(o.order.id, o.outcome === 'reject' ? 'reject' : 'confirm')
    }, wait),
  )
}

/** Pending orders do not reserve stock, so another order may have taken the units meanwhile. */
function hasStockFor(lines: Order['snapshot']['lines']): boolean {
  const needed = new Map<string, number>()
  for (const { editionId, quantity } of lines) {
    needed.set(editionId, (needed.get(editionId) ?? 0) + quantity)
  }
  return lines.every(({ nftId, editionId }) => {
    const edition = s()
      .nfts.find((n) => n.id === nftId)
      ?.editions.find((e) => e.id === editionId)
    return edition !== undefined && edition.available >= (needed.get(editionId) ?? 0)
  })
}

export function settleOrder(orderId: string, outcome: 'confirm' | 'reject'): Order {
  const o = s().orders.find((x) => x.order.id === orderId)
  if (!o) throw notFound('Pedido')
  if (o.order.status !== 'pending') return o.order // terminal states never change
  const timer = settleTimers.get(orderId)
  if (timer) clearTimeout(timer)
  settleTimers.delete(orderId)

  const soldOut = outcome === 'confirm' && !hasStockFor(o.order.snapshot.lines)
  if (outcome === 'confirm' && !soldOut) {
    // Deduct stock (emits nft.updated per NFT) and remove only the purchased quantities.
    for (const line of o.order.snapshot.lines) {
      const n = s().nfts.find((x) => x.id === line.nftId)
      const edition = n?.editions.find((e) => e.id === line.editionId)
      if (n && edition) {
        updateNft(n.id, {
          editions: [{ id: edition.id, available: Math.max(0, edition.available - line.quantity) }],
        })
      }
    }
    removePurchased(o.userId, o.order.snapshot.lines)
    const txHash = `0x${randomHex(32)}`
    o.order = {
      ...o.order,
      status: 'confirmed',
      txHash,
      explorerUrl: `${EXPLORERS[o.order.snapshot.network]}${txHash}`,
      updatedAt: nowIso(),
      version: o.order.version + 1,
    }
  } else {
    o.order = {
      ...o.order,
      status: 'rejected',
      rejectionReason: soldOut
        ? 'Um item esgotou antes da confirmação do pagamento (simulação).'
        : 'Pagamento recusado pela carteira (simulação).',
      updatedAt: nowIso(),
      version: o.order.version + 1,
    }
  }
  save()
  emit({ kind: 'order', event: orderEvent(o) })
  return o.order
}

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

/**
 * Every tab runs its own mock server over the same storage. Without this, a session created in
 * one tab would be unknown (401) in the others, and their next save would erase it.
 */
function followOtherTabs() {
  window.addEventListener('storage', (e) => {
    if (e.key !== STORAGE_KEY || !e.newValue) return
    try {
      const next = JSON.parse(e.newValue) as DbState | { schema: unknown }
      if (!('nfts' in next)) return
      state = next
      for (const o of state.orders) scheduleSettlement(o)
    } catch {
      // Not ours: keep the in-memory state.
    }
  })
}

async function init(): Promise<void> {
  followOtherTabs()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as DbState) : null
    if (parsed?.schema === 1) {
      state = parsed
      // Resume pending payments after a refresh.
      for (const o of state.orders) scheduleSettlement(o)
      return
    }
  } catch {
    // Corrupt storage: fall through to a fresh seed.
  }
  await reset()
}

/** Restores the known initial state (catalog, users, empty carts/orders, no sessions). */
async function reset(): Promise<void> {
  for (const t of settleTimers.values()) clearTimeout(t)
  settleTimers.clear()
  state = await createSeedState()
  save()
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// ---------------------------------------------------------------------------
// NFTs
// ---------------------------------------------------------------------------

interface NftPatch {
  price?: string
  compareAtPrice?: string | null
  editions?: { id: string; available: number }[]
}

/** The only way NFT data changes: bumps `version`, persists and emits `nft.updated`. */
function updateNft(id: string, patch: NftPatch): Nft {
  const n = findNft(id)
  if (patch.price !== undefined) n.price = patch.price
  if (patch.compareAtPrice !== undefined) n.compareAtPrice = patch.compareAtPrice
  for (const e of patch.editions ?? []) {
    const edition = n.editions.find((x) => x.id === e.id)
    if (!edition) throw notFound('Edição')
    edition.available = Math.max(0, Math.floor(e.available))
  }
  n.available = n.editions.reduce((acc, e) => acc + e.available, 0)
  n.version += 1
  save()
  emit({ kind: 'nft', event: nftEvent(n) })
  return toNft(n)
}

// ---------------------------------------------------------------------------
// Auth & sessions
// ---------------------------------------------------------------------------

function createSession(userId: string) {
  const token = `tok_${crypto.randomUUID()}${crypto.randomUUID()}`.replaceAll('-', '')
  const expiresAt = Date.now() + SESSION_TTL_MS
  s().sessions.push({ token, userId, expiresAt })
  save()
  return { token, expiresAt: new Date(expiresAt).toISOString(), user: toUser(findUser(userId)) }
}

/** null = unknown token, 'expired' = known but past expiry. */
function resolveToken(token: string): { user: DbUser; expiresAt: number } | 'expired' | null {
  const session = s().sessions.find((x) => x.token === token)
  if (!session) return null
  if (session.expiresAt <= Date.now()) return 'expired'
  return { user: findUser(session.userId), expiresAt: session.expiresAt }
}

async function register(input: { username: string; email: string; password: string }) {
  if (s().users.some((u) => u.email === input.email)) {
    throw new MockHttpError(409, 'EMAIL_TAKEN', 'Este e-mail já está cadastrado.', {
      fieldErrors: { email: 'Este e-mail já está cadastrado' },
    })
  }
  if (s().users.some((u) => u.username === input.username)) {
    throw new MockHttpError(409, 'USERNAME_TAKEN', 'Este nome de usuário já existe.', {
      fieldErrors: { username: 'Este nome de usuário já existe' },
    })
  }
  const salt = randomSalt()
  const user: DbUser = {
    id: randomId('u'),
    username: input.username,
    displayName: input.username,
    email: input.email,
    passwordHash: await hashPassword(input.password, salt),
    salt,
    avatarUrl: null,
    ensName: null,
    walletNickname: null,
    version: 1,
  }
  s().users.push(user)
  s().favorites[user.id] = { nftIds: [], version: 1 }
  s().carts[user.id] = { lines: [], version: 1, updatedAt: nowIso() }
  s().wallets[user.id] = []
  return createSession(user.id)
}

async function login(email: string, password: string) {
  const user = s().users.find((u) => u.email === email)
  const ok = user ? (await hashPassword(password, user.salt)) === user.passwordHash : false
  if (!user || !ok) {
    throw new MockHttpError(422, 'INVALID_CREDENTIALS', 'E-mail ou senha incorretos.')
  }
  return createSession(user.id)
}

function logout(token: string) {
  s().sessions = s().sessions.filter((x) => x.token !== token)
  save()
}

/** Marks every active session as expired (scenario "sessão expirada"). */
function expireSessions() {
  const past = Date.now() - 1
  for (const session of s().sessions) session.expiresAt = Math.min(session.expiresAt, past)
  save()
}

// ---------------------------------------------------------------------------
// Favorites
// ---------------------------------------------------------------------------

function favorites(userId: string) {
  const f = (s().favorites[userId] ??= { nftIds: [], version: 1 })
  return {
    items: f.nftIds.flatMap((id) => {
      const n = s().nfts.find((x) => x.id === id)
      return n ? [toSummary(n)] : []
    }),
    version: f.version,
  }
}

function setFavorite(userId: string, nftId: string, favorited: boolean) {
  findNft(nftId)
  const f = (s().favorites[userId] ??= { nftIds: [], version: 1 })
  const has = f.nftIds.includes(nftId)
  if (favorited && !has) f.nftIds.unshift(nftId)
  if (!favorited && has) f.nftIds = f.nftIds.filter((id) => id !== nftId)
  if (favorited !== has) f.version += 1
  save()
  return { nftId, favorited, version: f.version }
}

// ---------------------------------------------------------------------------
// Cart
// ---------------------------------------------------------------------------

function cartRecord(userId: string) {
  return (s().carts[userId] ??= { lines: [], version: 1, updatedAt: nowIso() })
}

function cartView(userId: string): Cart {
  const c = cartRecord(userId)
  return {
    version: c.version,
    updatedAt: c.updatedAt,
    items: c.lines.flatMap((line) => {
      const n = s().nfts.find((x) => x.id === line.nftId)
      const edition = n?.editions.find((e) => e.id === line.editionId)
      if (!n || !edition) return []
      return [
        {
          id: line.id,
          nftId: line.nftId,
          editionId: line.editionId,
          quantity: line.quantity,
          nft: {
            name: n.name,
            tokenId: n.tokenId,
            image: n.image,
            editionLabel: edition.label,
            price: n.price,
            available: edition.available,
            maxPerOrder: n.maxPerOrder,
            version: n.version,
          },
        },
      ]
    }),
  }
}

function touchCart(userId: string) {
  const c = cartRecord(userId)
  c.version += 1
  c.updatedAt = nowIso()
  save()
  return cartView(userId)
}

function availabilityError(name: string, label: string, max: number) {
  return new MockHttpError(
    409,
    'AVAILABILITY',
    max === 0
      ? `${name} (edição ${label}) está esgotado.`
      : `Só há ${max} unidade(s) disponível(is) de ${name} (edição ${label}).`,
    { details: { available: max } },
  )
}

function addCartItem(userId: string, input: LineRef) {
  const n = findNft(input.nftId)
  const { max, label } = limitFor(n, input.editionId)
  const c = cartRecord(userId)
  const line = c.lines.find((l) => l.editionId === input.editionId && l.nftId === input.nftId)
  const next = (line?.quantity ?? 0) + input.quantity
  if (next > max) throw availabilityError(n.name, label, max)
  if (line) line.quantity = next
  else c.lines.push({ id: randomId('ci'), ...input })
  return touchCart(userId)
}

function updateCartItem(userId: string, itemId: string, quantity: number) {
  const c = cartRecord(userId)
  const line = c.lines.find((l) => l.id === itemId)
  if (!line) throw notFound('Item do carrinho')
  const n = findNft(line.nftId)
  const { max, label } = limitFor(n, line.editionId)
  if (quantity > max) throw availabilityError(n.name, label, max)
  line.quantity = quantity
  return touchCart(userId)
}

function removeCartItem(userId: string, itemId: string) {
  const c = cartRecord(userId)
  if (!c.lines.some((l) => l.id === itemId)) throw notFound('Item do carrinho')
  c.lines = c.lines.filter((l) => l.id !== itemId)
  return touchCart(userId)
}

function mergeCart(userId: string, items: LineRef[], key: string | null) {
  if (key) {
    const done = s().mergeKeys ?? []
    const mergeKey = `${userId}:${key}`
    if (done.includes(mergeKey)) return { cart: cartView(userId), adjusted: [] }
    s().mergeKeys = [...done, mergeKey].slice(-100)
  }
  const c = cartRecord(userId)
  const adjusted: { nftId: string; editionId: string; requested: number; applied: number }[] = []
  for (const item of items) {
    const n = s().nfts.find((x) => x.id === item.nftId)
    const edition = n?.editions.find((e) => e.id === item.editionId)
    if (!n || !edition) {
      adjusted.push({ ...item, requested: item.quantity, applied: 0 })
      continue
    }
    const max = Math.min(edition.available, n.maxPerOrder)
    const line = c.lines.find((l) => l.editionId === item.editionId && l.nftId === item.nftId)
    const wanted = (line?.quantity ?? 0) + item.quantity
    const applied = Math.min(wanted, max)
    if (applied !== wanted) adjusted.push({ ...item, requested: item.quantity, applied })
    if (applied === 0) {
      if (line) c.lines = c.lines.filter((l) => l !== line)
      continue
    }
    if (line) line.quantity = applied
    else
      c.lines.push({
        id: randomId('ci'),
        nftId: item.nftId,
        editionId: item.editionId,
        quantity: applied,
      })
  }
  return { cart: touchCart(userId), adjusted }
}

function removePurchased(userId: string, lines: readonly LineRef[]) {
  const c = cartRecord(userId)
  for (const bought of lines) {
    const line = c.lines.find((l) => l.editionId === bought.editionId && l.nftId === bought.nftId)
    if (!line) continue
    line.quantity -= bought.quantity
    if (line.quantity <= 0) c.lines = c.lines.filter((l) => l !== line)
  }
  touchCart(userId)
}

// ---------------------------------------------------------------------------
// Quote
// ---------------------------------------------------------------------------

function findCoupon(code: string) {
  const coupon = couponFixtures.find((c) => c.code === code)
  if (!coupon) {
    throw new MockHttpError(422, 'COUPON_INVALID', 'Cupom inválido.', {
      fieldErrors: { couponCode: 'Cupom inválido' },
    })
  }
  if (Date.parse(coupon.expiresAt) <= Date.now()) {
    throw new MockHttpError(422, 'COUPON_EXPIRED', 'Este cupom expirou.', {
      fieldErrors: { couponCode: 'Este cupom expirou' },
    })
  }
  return coupon
}

function createQuote(
  input: { items: LineRef[]; couponCode: string | null; network: Network },
  userId: string | null,
): Quote {
  const issues: QuoteIssue[] = []
  const lines: Quote['lines'] = []
  for (const item of input.items) {
    const n = s().nfts.find((x) => x.id === item.nftId)
    const edition = n?.editions.find((e) => e.id === item.editionId)
    if (!n || !edition) {
      issues.push({ nftId: item.nftId, editionId: item.editionId, kind: 'not_found', available: 0 })
      continue
    }
    const max = Math.min(edition.available, n.maxPerOrder)
    if (edition.available === 0) {
      issues.push({ ...item, kind: 'unavailable', available: 0 })
    } else if (item.quantity > max) {
      issues.push({ ...item, kind: 'insufficient', available: max })
    }
    lines.push({
      nftId: n.id,
      editionId: edition.id,
      name: n.name,
      editionLabel: edition.label,
      quantity: item.quantity,
      unitPrice: n.price,
      lineTotal: times(n.price, item.quantity),
      available: edition.available,
      nftVersion: n.version,
    })
  }
  const coupon = input.couponCode ? findCoupon(input.couponCode) : null
  const subtotal = sum(lines.map((l) => l.lineTotal))
  const discount = coupon ? percentOf(subtotal, coupon.percentOff) : '0'
  const networkFee = lines.length ? networkFees[input.network] : '0'
  const quote: Quote = {
    quoteId: randomId('q'),
    network: input.network,
    lines,
    issues,
    coupon: coupon ? { code: coupon.code, percentOff: coupon.percentOff } : null,
    subtotal,
    discount,
    networkFee,
    total: add(subFloor(subtotal, discount), networkFee),
    expiresAt: new Date(Date.now() + QUOTE_TTL_MS).toISOString(),
  }
  s().quotes[quote.quoteId] = { quote, items: input.items, couponCode: input.couponCode, userId }
  s().quotes = Object.fromEntries(Object.entries(s().quotes).slice(-MAX_QUOTES))
  save()
  return quote
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

function findOrderByKey(key: string) {
  return s().orders.find((o) => o.idempotencyKey === key)
}

/** Compares the stored quote with current data. Returns the list of changes. */
function staleChanges(dbQuote: { quote: Quote; couponCode: string | null }, network: Network) {
  const changes: QuoteStaleDetails['changes'] = []
  const { quote } = dbQuote
  if (Date.parse(quote.expiresAt) <= Date.now()) {
    changes.push({
      nftId: '',
      editionId: null,
      name: 'Cotação',
      field: 'expired',
      from: quote.expiresAt,
      to: nowIso(),
    })
  }
  for (const line of quote.lines) {
    const n = s().nfts.find((x) => x.id === line.nftId)
    const edition = n?.editions.find((e) => e.id === line.editionId)
    if (!n || !edition) {
      changes.push({
        nftId: line.nftId,
        editionId: line.editionId,
        name: line.name,
        field: 'available',
        from: String(line.quantity),
        to: '0',
      })
      continue
    }
    if (compare(n.price, line.unitPrice) !== 0) {
      changes.push({
        nftId: n.id,
        editionId: edition.id,
        name: n.name,
        field: 'price',
        from: line.unitPrice,
        to: n.price,
      })
    }
    if (edition.available < line.quantity) {
      changes.push({
        nftId: n.id,
        editionId: edition.id,
        name: n.name,
        field: 'available',
        from: String(line.quantity),
        to: String(edition.available),
      })
    }
  }
  if (quote.coupon) {
    const coupon = couponFixtures.find((c) => c.code === quote.coupon?.code)
    if (!coupon || Date.parse(coupon.expiresAt) <= Date.now()) {
      changes.push({
        nftId: '',
        editionId: null,
        name: 'Cupom',
        field: 'coupon',
        from: quote.coupon.code,
        to: '',
      })
    }
  }
  if (network !== quote.network) {
    changes.push({
      nftId: '',
      editionId: null,
      name: 'Taxa de rede',
      field: 'fee',
      from: quote.networkFee,
      to: networkFees[network],
    })
  }
  return changes
}

function createOrder(args: {
  userId: string
  key: string
  payloadHash: string
  body: CreateOrderRequest
  outcome: 'confirm' | 'reject' | 'hang'
}): { order: Order; replayed: boolean } {
  const existing = findOrderByKey(args.key)
  if (existing) {
    if (existing.userId !== args.userId || existing.payloadHash !== args.payloadHash) {
      throw new MockHttpError(
        409,
        'IDEMPOTENCY',
        'Esta chave de idempotência já foi usada com outro conteúdo.',
      )
    }
    return { order: existing.order, replayed: true }
  }

  const dbQuote = s().quotes[args.body.quoteId]
  if (!dbQuote || (dbQuote.userId !== null && dbQuote.userId !== args.userId)) {
    throw new MockHttpError(409, 'QUOTE_STALE', 'A cotação não existe mais. Revise o pedido.', {
      details: {
        changes: [
          {
            nftId: '',
            editionId: null,
            name: 'Cotação',
            field: 'expired',
            from: args.body.quoteId,
            to: '',
          },
        ],
      },
    })
  }
  if (dbQuote.quote.issues.length) {
    throw new MockHttpError(409, 'AVAILABILITY', 'Há itens indisponíveis no pedido.', {
      details: { issues: dbQuote.quote.issues },
    })
  }
  const changes = staleChanges(dbQuote, args.body.network)
  if (changes.length) {
    const soldOut = changes.some((c) => c.field === 'available')
    throw new MockHttpError(
      409,
      soldOut ? 'AVAILABILITY' : 'QUOTE_STALE',
      soldOut
        ? 'A disponibilidade mudou. Revise o pedido.'
        : 'Preço, cupom ou taxa mudaram. Revise e confirme novamente.',
      { details: { changes } satisfies QuoteStaleDetails },
    )
  }

  const wallet = (s().wallets[args.userId] ?? []).find((w) => w.id === args.body.walletId)
  if (!wallet) {
    throw new MockHttpError(422, 'VALIDATION', 'Selecione uma carteira cadastrada.', {
      fieldErrors: { walletId: 'Selecione uma carteira cadastrada' },
    })
  }

  const { quote } = dbQuote
  const now = nowIso()
  const order: Order = {
    id: randomId('ord'),
    status: 'pending',
    createdAt: now,
    updatedAt: now,
    snapshot: {
      lines: quote.lines.map((l) => {
        const n = findNft(l.nftId)
        return {
          nftId: l.nftId,
          editionId: l.editionId,
          name: l.name,
          tokenId: n.tokenId,
          editionLabel: l.editionLabel,
          image: n.image,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          lineTotal: l.lineTotal,
        }
      }),
      couponCode: quote.coupon?.code ?? null,
      subtotal: quote.subtotal,
      discount: quote.discount,
      networkFee: quote.networkFee,
      total: quote.total,
      network: args.body.network,
      wallet: {
        id: wallet.id,
        type: wallet.type,
        nickname: wallet.nickname,
        address: wallet.address,
      },
    },
    txHash: null,
    explorerUrl: null,
    rejectionReason: null,
    version: 1,
  }
  const record: DbOrder = {
    order,
    userId: args.userId,
    idempotencyKey: args.key,
    payloadHash: args.payloadHash,
    settleAt: args.outcome === 'hang' ? null : Date.now() + SETTLE_DELAY_MS,
    outcome: args.outcome,
  }
  s().orders.push(record)
  // A quote is consumed by one order.
  s().quotes = Object.fromEntries(Object.entries(s().quotes).filter(([id]) => id !== quote.quoteId))
  save()
  scheduleSettlement(record)
  return { order, replayed: false }
}

function getOrder(userId: string, orderId: string): Order {
  const o = s().orders.find((x) => x.order.id === orderId)
  // Other users' orders are reported as missing (no existence leak).
  if (o?.userId !== userId) throw notFound('Pedido')
  return o.order
}

function markTimedOut(key: string): boolean {
  if (s().timedOutKeys.includes(key)) return false
  s().timedOutKeys.push(key)
  save()
  return true
}

// ---------------------------------------------------------------------------
// Profile & wallets
// ---------------------------------------------------------------------------

function profile(userId: string): Profile {
  const u = findUser(userId)
  return {
    id: u.id,
    displayName: u.displayName,
    username: u.username,
    email: u.email,
    ensName: u.ensName,
    walletNickname: u.walletNickname,
    avatarUrl: u.avatarUrl,
    version: u.version,
  }
}

function updateProfile(
  userId: string,
  input: Pick<Profile, 'displayName' | 'username' | 'email' | 'ensName' | 'walletNickname'>,
) {
  const others = s().users.filter((u) => u.id !== userId)
  if (others.some((u) => u.username === input.username)) {
    throw new MockHttpError(409, 'USERNAME_TAKEN', 'Este nome de usuário já existe.', {
      fieldErrors: { username: 'Este nome de usuário já existe' },
    })
  }
  if (others.some((u) => u.email === input.email)) {
    throw new MockHttpError(409, 'EMAIL_TAKEN', 'Este e-mail já está cadastrado.', {
      fieldErrors: { email: 'Este e-mail já está cadastrado' },
    })
  }
  const u = findUser(userId)
  Object.assign(u, input, { version: u.version + 1 })
  save()
  return profile(userId)
}

function setAvatar(userId: string, dataUrl: string | null) {
  const u = findUser(userId)
  u.avatarUrl = dataUrl
  u.version += 1
  save()
  return profile(userId)
}

async function changePassword(userId: string, current: string, next: string) {
  const u = findUser(userId)
  if ((await hashPassword(current, u.salt)) !== u.passwordHash) {
    throw new MockHttpError(422, 'VALIDATION', 'Senha atual incorreta.', {
      fieldErrors: { currentPassword: 'Senha atual incorreta' },
    })
  }
  u.salt = randomSalt()
  u.passwordHash = await hashPassword(next, u.salt)
  u.version += 1
  save()
}

function wallets(userId: string): Wallet[] {
  return s().wallets[userId] ?? []
}

function createWallet(userId: string, input: Omit<Wallet, 'id' | 'version'>): Wallet {
  const list = (s().wallets[userId] ??= [])
  if (list.some((w) => w.role === input.role)) {
    throw new MockHttpError(
      409,
      'CONFLICT',
      `Você já tem uma carteira ${input.role === 'primary' ? 'principal' : 'secundária'}.`,
      { fieldErrors: { role: 'Já existe uma carteira com este papel' } },
    )
  }
  const wallet: Wallet = { ...input, id: randomId('w'), version: 1 }
  list.push(wallet)
  save()
  return wallet
}

function updateWallet(userId: string, walletId: string, patch: UpdateWalletRequest): Wallet {
  const list = s().wallets[userId] ?? []
  const index = list.findIndex((w) => w.id === walletId)
  const current = list[index]
  if (!current) throw notFound('Carteira')
  if (current.version !== patch.version) {
    throw new MockHttpError(409, 'CONFLICT', 'A carteira foi alterada em outra sessão. Recarregue.')
  }
  const { version: _v, ...fields } = patch
  const defined = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined))
  const next: Wallet = { ...current, ...defined, version: current.version + 1 }
  list[index] = next
  save()
  return next
}

function walletConnection(userId: string): WalletConnection | null {
  return s().connections?.[userId] ?? null
}

function connectWallet(userId: string, input: ConnectWalletRequest): WalletConnection {
  const wallet = wallets(userId).find((w) => w.id === input.walletId)
  if (!wallet) throw notFound('Carteira')
  if (wallet.type !== input.type) {
    const message = `Esta carteira está cadastrada como ${WALLET_TYPE_LABELS[wallet.type]}.`
    throw new MockHttpError(422, 'VALIDATION', message, { fieldErrors: { type: message } })
  }
  const connection = { ...input, connectedAt: nowIso() }
  s().connections = { ...s().connections, [userId]: connection }
  save()
  return connection
}

function disconnectWallet(userId: string) {
  s().connections = Object.fromEntries(
    Object.entries(s().connections ?? {}).filter(([id]) => id !== userId),
  )
  save()
}

export const db = {
  init,
  reset,
  subscribe,
  emitRaw: emit,
  snapshot: () => s(),
  // nfts
  nfts: () => s().nfts,
  getNft: (id: string) => toNft(findNft(id)),
  findNftRecord: findNft,
  updateNft,
  // auth
  register,
  login,
  logout,
  createSession,
  resolveToken,
  expireSessions,
  findUserByEmail: (email: string) => s().users.find((u) => u.email === email) ?? null,
  user: (id: string) => toUser(findUser(id)),
  // favorites
  favorites,
  setFavorite,
  // cart
  cart: cartView,
  addCartItem,
  updateCartItem,
  removeCartItem,
  mergeCart,
  // quote & orders
  createQuote,
  createOrder,
  getOrder,
  settleOrder,
  markTimedOut,
  orders: () => s().orders,
  // profile & wallets
  profile,
  updateProfile,
  setAvatar,
  changePassword,
  wallets,
  walletConnection,
  connectWallet,
  disconnectWallet,
  createWallet,
  updateWallet,
}

export type MockDb = typeof db
export { MockHttpError } from './errors'
