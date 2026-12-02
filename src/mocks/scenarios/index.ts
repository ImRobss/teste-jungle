import type { ApiErrorCode } from '@/shared/contracts'

import { createRng, type Rng } from '../lib/random'

/**
 * Deterministic network/failure scenarios (CHALLENGE §6, PLANO §2.8).
 *
 * Selection, in priority order: `?scenario=<name>` in the URL (persisted), the dev panel /
 * `window.__mock.setScenario(name)`, then localStorage `kurio:mock:scenario`. Default: `default`.
 * Every activation resets counters and the latency RNG, so runs are reproducible.
 */

export interface ErrorRule {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE' | '*'
  /** Matched against the path after the API base, e.g. /^\/nfts$/ */
  path: RegExp
  status: number
  code: ApiErrorCode
  message: string
  /** Fail only the first N matching requests (then succeed). Omit = always. */
  times?: number
}

export type Latency = { kind: 'fixed'; ms: number } | { kind: 'range'; min: number; max: number }

export interface Scenario {
  name: string
  label: string
  description: string
  latency: Latency
  offline?: boolean
  emptyCatalog?: boolean
  /** Catalog list: even requests slow, odd fast → responses arrive out of order. */
  outOfOrder?: boolean
  /** The first GET /nfts and GET /nfts/:id never answer: the client's own timeout fires. */
  hangCatalogOnce?: boolean
  errors?: ErrorRule[]
  /** Mutates the first order line right before validating the order (once). */
  checkout?: 'price-changed' | 'sold-out'
  /** First POST /orders per Idempotency-Key creates the order, then never answers. */
  orderTimeoutOnce?: boolean
  payment: 'confirm' | 'reject' | 'hang'
  /** Side effect on activation (e.g. expire current sessions). */
  onActivate?: 'expire-sessions'
}

const FAST: Latency = { kind: 'range', min: 80, max: 350 }
const AUTHED = /^\/(favorites|cart|orders|profile|wallets|auth\/session)/

export const SCENARIOS: Scenario[] = [
  {
    name: 'default',
    label: 'Sucesso',
    description: 'Respostas rápidas, pagamento confirmado.',
    latency: FAST,
    payment: 'confirm',
  },
  {
    name: 'empty',
    label: 'Catálogo vazio',
    description: 'GET /nfts sem resultados.',
    latency: FAST,
    emptyCatalog: true,
    payment: 'confirm',
  },
  {
    name: 'slow',
    label: 'Lento (2,5 s)',
    description: 'Latência fixa de 2,5 s em tudo.',
    latency: { kind: 'fixed', ms: 2500 },
    payment: 'confirm',
  },
  {
    name: 'variable-latency',
    label: 'Latência variável',
    description: '200 ms a 3 s, sequência fixa (seed).',
    latency: { kind: 'range', min: 200, max: 3000 },
    payment: 'confirm',
  },
  {
    name: 'out-of-order',
    label: 'Fora de ordem',
    description: 'Catálogo: requisições pares lentas (1,5 s), ímpares rápidas.',
    latency: FAST,
    outOfOrder: true,
    payment: 'confirm',
  },
  {
    name: 'offline',
    label: 'Sem conexão',
    description: 'Toda requisição REST falha na rede.',
    latency: { kind: 'fixed', ms: 150 },
    offline: true,
    payment: 'confirm',
  },
  {
    name: 'catalog-error',
    label: 'Catálogo 503 (2×)',
    description: 'As 2 primeiras chamadas a GET /nfts retornam 503; a seguinte funciona.',
    latency: FAST,
    errors: [
      {
        method: 'GET',
        path: /^\/nfts$/,
        status: 503,
        code: 'UNAVAILABLE',
        message: 'Serviço temporariamente indisponível.',
        times: 2,
      },
    ],
    payment: 'confirm',
  },
  {
    name: 'request-timeout',
    label: 'Timeout do catálogo (1×)',
    description:
      'A 1ª chamada ao catálogo e a 1ª ao detalhe nunca respondem (timeout do cliente); as seguintes funcionam.',
    latency: FAST,
    hangCatalogOnce: true,
    payment: 'confirm',
  },
  {
    name: 'server-error',
    label: 'Erro 503 em tudo',
    description: 'Todas as rotas retornam 503.',
    latency: FAST,
    errors: [
      {
        method: '*',
        path: /.*/,
        status: 503,
        code: 'UNAVAILABLE',
        message: 'Serviço temporariamente indisponível.',
      },
    ],
    payment: 'confirm',
  },
  {
    name: 'detail-not-found',
    label: 'Detalhe 404',
    description: 'GET /nfts/:id sempre 404.',
    latency: FAST,
    errors: [
      {
        method: 'GET',
        path: /^\/nfts\/[^/]+$/,
        status: 404,
        code: 'NOT_FOUND',
        message: 'NFT não encontrado.',
      },
    ],
    payment: 'confirm',
  },
  {
    name: 'favorites-fail',
    label: 'Favoritar falha',
    description: 'POST/DELETE /favorites retornam 503 (rollback do update otimista).',
    latency: FAST,
    errors: [
      {
        method: 'POST',
        path: /^\/favorites\//,
        status: 503,
        code: 'UNAVAILABLE',
        message: 'Não foi possível salvar o favorito.',
      },
      {
        method: 'DELETE',
        path: /^\/favorites\//,
        status: 503,
        code: 'UNAVAILABLE',
        message: 'Não foi possível remover o favorito.',
      },
    ],
    payment: 'confirm',
  },
  {
    name: 'session-expired',
    label: 'Sessão expirada',
    description: 'Expira as sessões ativas ao ativar (401 SESSION_EXPIRED).',
    latency: FAST,
    onActivate: 'expire-sessions',
    payment: 'confirm',
  },
  {
    name: 'unauthorized',
    label: '401 em rotas privadas',
    description: 'Rotas autenticadas retornam 401.',
    latency: FAST,
    errors: [
      {
        method: '*',
        path: AUTHED,
        status: 401,
        code: 'UNAUTHENTICATED',
        message: 'Faça login para continuar.',
      },
    ],
    payment: 'confirm',
  },
  {
    name: 'forbidden',
    label: '403 em rotas privadas',
    description: 'Rotas autenticadas retornam 403.',
    latency: FAST,
    errors: [
      {
        method: '*',
        path: AUTHED,
        status: 403,
        code: 'FORBIDDEN',
        message: 'Você não tem permissão para esta ação.',
      },
    ],
    payment: 'confirm',
  },
  {
    name: 'register-conflict',
    label: 'Cadastro em conflito',
    description: 'POST /auth/register retorna 409 EMAIL_TAKEN.',
    latency: FAST,
    errors: [
      {
        method: 'POST',
        path: /^\/auth\/register$/,
        status: 409,
        code: 'EMAIL_TAKEN',
        message: 'Este e-mail já está cadastrado.',
      },
    ],
    payment: 'confirm',
  },
  {
    name: 'cart-merge-error',
    label: 'Merge do carrinho falha',
    description: 'POST /cart/merge retorna 503 (os itens do visitante ficam no dispositivo).',
    latency: FAST,
    errors: [
      {
        method: 'POST',
        path: /^\/cart\/merge$/,
        status: 503,
        code: 'UNAVAILABLE',
        message: 'Não foi possível juntar os carrinhos.',
      },
    ],
    payment: 'confirm',
  },
  {
    name: 'wallet-rejected',
    label: 'Conexão recusada (1×)',
    description: 'A 1ª conexão de carteira é recusada na carteira; a seguinte conecta.',
    latency: FAST,
    errors: [
      {
        method: 'POST',
        path: /^\/wallets\/connection$/,
        status: 409,
        code: 'WALLET_REJECTED',
        message: 'A conexão foi recusada na carteira.',
        times: 1,
      },
    ],
    payment: 'confirm',
  },
  {
    name: 'checkout-price-changed',
    label: 'Preço muda no checkout',
    description:
      'Ao confirmar, o preço do 1º item sobe 10% (nft.updated) e o pedido volta 409 QUOTE_STALE.',
    latency: FAST,
    checkout: 'price-changed',
    payment: 'confirm',
  },
  {
    name: 'checkout-sold-out',
    label: 'Esgota no checkout',
    description:
      'Ao confirmar, a edição do 1º item esgota (nft.updated) e o pedido volta 409 AVAILABILITY.',
    latency: FAST,
    checkout: 'sold-out',
    payment: 'confirm',
  },
  {
    name: 'order-timeout',
    label: 'Timeout após criar pedido',
    description:
      'A 1ª tentativa cria o pedido e nunca responde (timeout do cliente); o reenvio com a mesma chave recupera o mesmo pedido.',
    latency: FAST,
    orderTimeoutOnce: true,
    payment: 'confirm',
  },
  {
    name: 'payment-rejected',
    label: 'Pagamento recusado',
    description: 'O pedido termina em rejected.',
    latency: FAST,
    payment: 'reject',
  },
  {
    name: 'payment-pending',
    label: 'Pagamento travado',
    description: 'O pedido fica pending até __mock.settleOrder().',
    latency: FAST,
    payment: 'hang',
  },
]

export const SCENARIO_STORAGE_KEY = 'kurio:mock:scenario'
const LATENCY_SEED = 4242

interface Runtime {
  scenario: Scenario
  rng: Rng
  ruleHits: Map<ErrorRule, number>
  catalogRequests: number
  hung: Set<'list' | 'detail'>
  checkoutTriggered: boolean
  paymentOverride: Scenario['payment'] | null
}

const byName = (name: string | null) => SCENARIOS.find((s) => s.name === name)

function fresh(scenario: Scenario): Runtime {
  return {
    scenario,
    rng: createRng(LATENCY_SEED),
    ruleHits: new Map(),
    catalogRequests: 0,
    hung: new Set(),
    checkoutTriggered: false,
    paymentOverride: null,
  }
}

const DEFAULT_SCENARIO: Scenario = (() => {
  const first = SCENARIOS[0]
  if (!first) throw new Error('No scenarios defined')
  return first
})()

let runtime: Runtime = fresh(DEFAULT_SCENARIO)
let onActivate: ((scenario: Scenario) => void) | null = null

export const scenarios = {
  list: () => SCENARIOS.map(({ name, label, description }) => ({ name, label, description })),
  current: () => runtime.scenario,

  /**
   * Reads ?scenario= (persisting it) or localStorage. Only a fresh navigation to ?scenario=
   * runs the activation side effect: a reload or a persisted scenario must not repeat it
   * (e.g. expire the session the user just created).
   */
  init(activate: (scenario: Scenario) => void) {
    onActivate = activate
    const fromUrl = byName(new URL(window.location.href).searchParams.get('scenario'))
    let persisted: Scenario | undefined
    try {
      if (fromUrl) localStorage.setItem(SCENARIO_STORAGE_KEY, fromUrl.name)
      else persisted = byName(localStorage.getItem(SCENARIO_STORAGE_KEY))
    } catch {
      // Storage blocked: the URL scenario still applies to this page load.
    }
    runtime = fresh(fromUrl ?? persisted ?? DEFAULT_SCENARIO)
    const navigation = performance
      .getEntriesByType('navigation')
      .find((entry) => entry instanceof PerformanceNavigationTiming)
    if (fromUrl && navigation?.type === 'navigate') activate(fromUrl)
  },

  set(name: string) {
    const scenario = byName(name)
    if (!scenario)
      throw new Error(
        `Unknown scenario "${name}". Options: ${SCENARIOS.map((s) => s.name).join(', ')}`,
      )
    runtime = fresh(scenario)
    try {
      localStorage.setItem(SCENARIO_STORAGE_KEY, name)
    } catch {
      // ignore
    }
    onActivate?.(scenario)
  },

  latencyFor(method: string, path: string): number {
    const { scenario } = runtime
    if (scenario.outOfOrder && method === 'GET' && path === '/nfts') {
      const index = runtime.catalogRequests++
      return index % 2 === 0 ? 1500 : 150
    }
    const l = scenario.latency
    if (l.kind === 'fixed') return l.ms
    return l.min + Math.floor(runtime.rng.next() * (l.max - l.min))
  },

  /** True when this request must never be answered (once per kind of route). */
  takeHang(method: string, path: string): boolean {
    if (!runtime.scenario.hangCatalogOnce || method !== 'GET') return false
    if (!/^\/nfts(\/[^/]+)?$/.test(path)) return false
    const kind = path === '/nfts' ? 'list' : 'detail'
    if (runtime.hung.has(kind)) return false
    runtime.hung.add(kind)
    return true
  },

  matchError(method: string, path: string): ErrorRule | null {
    for (const rule of runtime.scenario.errors ?? []) {
      if (rule.method !== '*' && rule.method !== method) continue
      if (!rule.path.test(path)) continue
      const hits = runtime.ruleHits.get(rule) ?? 0
      if (rule.times !== undefined && hits >= rule.times) continue
      runtime.ruleHits.set(rule, hits + 1)
      return rule
    }
    return null
  },

  /** Returns the checkout mutation to apply once, or null. */
  takeCheckoutTrigger(): Scenario['checkout'] | null {
    if (!runtime.scenario.checkout || runtime.checkoutTriggered) return null
    runtime.checkoutTriggered = true
    return runtime.scenario.checkout
  },

  payment: (): Scenario['payment'] => runtime.paymentOverride ?? runtime.scenario.payment,
  setPayment(outcome: Scenario['payment'] | null) {
    runtime.paymentOverride = outcome
  },
}
