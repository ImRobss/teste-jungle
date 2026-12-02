import type { QueryClient } from '@tanstack/react-query'

import type {
  Cart,
  FavoritesResponse,
  Nft,
  NftListResponse,
  NftUpdatedEvent,
  Order,
  OrderUpdatedEvent,
} from '@/shared/contracts'
import { compare, formatEth } from '@/shared/money'
import { queryKeys } from '@/shared/query/keys'

/**
 * Applies socket events to the TanStack Query cache. Every write checks the cached
 * resource `version` (never regress). Quotes are invalidated, never patched: totals
 * always come from the API.
 */

function patchSummary<
  T extends {
    id: string
    version: number
    price: string
    compareAtPrice: string | null
    available: number
  },
>(item: T, e: NftUpdatedEvent): T {
  if (item.id !== e.resource.id || item.version >= e.version) return item
  return {
    ...item,
    price: e.data.price,
    compareAtPrice: e.data.compareAtPrice,
    available: e.data.available,
    version: e.version,
  }
}

export type KnownNftState = Map<string, { price: string; available: number }>

/** Last known price/availability (cache first, then previous events), to describe the change. */
function previousState(
  qc: QueryClient,
  e: NftUpdatedEvent,
  known: KnownNftState,
): { price: string; available: number } | null {
  const detail = qc.getQueryData<Nft>(queryKeys.nft.detail(e.resource.id))
  if (detail) return { price: detail.price, available: detail.available }
  for (const [, list] of qc.getQueriesData<NftListResponse>({
    queryKey: queryKeys.catalog.all(),
  })) {
    const item = list?.items.find((i) => i.id === e.resource.id)
    if (item) return { price: item.price, available: item.available }
  }
  return known.get(e.resource.id) ?? null
}

/** Newest version of the NFT that REST (or an event) already put in the cache; -1 = unknown. */
function cachedNftVersion(qc: QueryClient, id: string, userId: string | null): number {
  const versions = [qc.getQueryData<Nft>(queryKeys.nft.detail(id))?.version ?? -1]
  const addFrom = (items: { id: string; version: number }[] | undefined) => {
    for (const item of items ?? []) if (item.id === id) versions.push(item.version)
  }
  for (const [, list] of qc.getQueriesData<NftListResponse>({
    queryKey: queryKeys.catalog.all(),
  })) {
    addFrom(list?.items)
  }
  if (userId) {
    const user = queryKeys.user(userId)
    addFrom(qc.getQueryData<FavoritesResponse>(user.favorites())?.items)
    addFrom(
      qc
        .getQueryData<Cart>(user.cart())
        ?.items.map((i) => ({ id: i.nftId, version: i.nft.version })),
    )
  }
  return Math.max(...versions)
}

export function describeNftChange(
  e: NftUpdatedEvent,
  before: { price: string; available: number } | null,
): string | null {
  const { name, price, available } = e.data
  if (available === 0 && (before === null || before.available > 0)) return `${name} esgotou.`
  if (before === null) return `${name} foi atualizado: ${formatEth(price)}.`
  if (compare(before.price, price) !== 0) {
    return `O preço de ${name} mudou de ${formatEth(before.price)} para ${formatEth(price)}.`
  }
  if (before.available !== available) {
    return `A disponibilidade de ${name} mudou para ${available}.`
  }
  return null
}

/** Returns an accessible description of the change (or null when nothing visible changed). */
export function applyNftUpdated(
  qc: QueryClient,
  e: NftUpdatedEvent,
  userId: string | null,
  known: KnownNftState = new Map(),
): string | null {
  // Older than what REST already returned: announcing it would report a change that never happened.
  if (e.version < cachedNftVersion(qc, e.resource.id, userId)) return null

  const message = describeNftChange(e, previousState(qc, e, known))
  known.set(e.resource.id, { price: e.data.price, available: e.data.available })

  qc.setQueryData<Nft>(queryKeys.nft.detail(e.resource.id), (old) => {
    if (!old || old.version >= e.version) return old
    return {
      ...patchSummary(old, e),
      editions: old.editions.map((ed) => {
        const next = e.data.editions.find((x) => x.id === ed.id)
        return next ? { ...ed, available: next.available } : ed
      }),
    }
  })

  qc.setQueriesData<NftListResponse>({ queryKey: queryKeys.catalog.all() }, (old) =>
    old ? { ...old, items: old.items.map((i) => patchSummary(i, e)) } : old,
  )

  // The patch is immediate; the refetch fixes what it cannot know (sort order, price filter,
  // facet counts) and supersedes any response that was already in flight.
  void qc.invalidateQueries({ queryKey: queryKeys.catalog.all() })
  void qc.invalidateQueries({ queryKey: queryKeys.nft.detail(e.resource.id) })

  if (userId) {
    const user = queryKeys.user(userId)
    qc.setQueryData<FavoritesResponse>(user.favorites(), (old) =>
      old ? { ...old, items: old.items.map((i) => patchSummary(i, e)) } : old,
    )
    const cart = qc.getQueryData<Cart>(user.cart())
    if (cart?.items.some((i) => i.nftId === e.resource.id)) {
      void qc.invalidateQueries({ queryKey: user.cart() })
    }
    // Any quote containing this NFT is now suspect: re-quote from the API.
    void qc.invalidateQueries({ queryKey: user.quotes() })
  }
  void qc.invalidateQueries({ queryKey: queryKeys.guestQuote.all() })

  return message
}

export function applyOrderUpdated(
  qc: QueryClient,
  e: OrderUpdatedEvent,
  userId: string | null,
): boolean {
  // Events from another session/user are discarded (isolation).
  if (!userId || e.userId !== userId) return false
  const key = queryKeys.user(userId).order(e.resource.id)
  qc.setQueryData<Order>(key, (old) => {
    if (!old || old.version >= e.version) return old
    return { ...old, ...e.data, version: e.version }
  })
  void qc.invalidateQueries({ queryKey: key })
  if (e.data.status === 'confirmed') {
    void qc.invalidateQueries({ queryKey: queryKeys.user(userId).cart() })
  }
  return true
}

/** After a reconnect: refetch active resources from REST (events may have been missed). */
export function reconcile(qc: QueryClient, userId: string | null) {
  void qc.invalidateQueries({ queryKey: queryKeys.catalog.all(), refetchType: 'active' })
  void qc.invalidateQueries({ queryKey: queryKeys.nft.all(), refetchType: 'active' })
  void qc.invalidateQueries({ queryKey: queryKeys.guestQuote.all(), refetchType: 'active' })
  if (userId)
    void qc.invalidateQueries({ queryKey: queryKeys.user(userId).all, refetchType: 'active' })
}
