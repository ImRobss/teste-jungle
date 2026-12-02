import type { AuthResponse, Nft, Order, RealtimeEvent } from '@/shared/contracts'

import { db } from './db'
import { scenarios, type Scenario } from './scenarios'
import { socketControl } from './socket'

/**
 * `window.__mock`: control API for E2E tests and the dev panel (src/mocks/devtools).
 * It only changes the mock db/scenario; the db then emits through the mocked socket.
 * The application UI never calls it.
 */
export interface MockControl {
  ready: true
  reset: (scenario?: string) => Promise<void>
  setScenario: (name: string) => void
  getScenario: () => string
  scenarios: () => { name: string; label: string; description: string }[]
  updateNft: (
    id: string,
    patch: {
      price?: string
      compareAtPrice?: string | null
      editions?: { id: string; available: number }[]
    },
  ) => Nft
  getNft: (id: string) => Nft
  emitDuplicate: (eventId?: string) => RealtimeEvent
  emitStale: (nftId: string) => RealtimeEvent
  dropConnection: () => void
  restoreConnection: () => void
  connections: () => { id: number; userId: string | null }[]
  setOrderOutcome: (outcome: 'confirm' | 'reject' | 'hang' | null) => void
  settleOrder: (orderId: string, outcome: 'confirm' | 'reject') => Order
  expireSessions: () => void
  /** Creates a session for a fixture user without the login form (test setup). */
  login: (email: string) => AuthResponse
  /** Deep copy of the db state, for debugging. */
  state: () => unknown
}

declare global {
  interface Window {
    __mock?: MockControl
  }
}

export function applyScenario(scenario: Scenario) {
  if (scenario.onActivate === 'expire-sessions') db.expireSessions()
}

export function installControl() {
  const control: MockControl = {
    ready: true,
    async reset(scenario = 'default') {
      await db.reset()
      socketControl.restoreConnection()
      scenarios.set(scenario)
    },
    setScenario: (name) => scenarios.set(name),
    getScenario: () => scenarios.current().name,
    scenarios: () => scenarios.list(),
    updateNft: (id, patch) => db.updateNft(id, patch),
    getNft: (id) => db.getNft(id),
    emitDuplicate: (eventId) => socketControl.emitDuplicate(eventId),
    emitStale: (nftId) => socketControl.emitStale(nftId),
    dropConnection: () => socketControl.dropConnection(),
    restoreConnection: () => socketControl.restoreConnection(),
    connections: () => socketControl.connections(),
    setOrderOutcome: (outcome) => scenarios.setPayment(outcome),
    settleOrder: (orderId, outcome) => db.settleOrder(orderId, outcome),
    expireSessions: () => db.expireSessions(),
    login(email) {
      const user = db.findUserByEmail(email)
      if (!user) throw new Error(`No fixture user with e-mail ${email}`)
      return db.createSession(user.id)
    },
    state: () => structuredClone(db.snapshot()),
  }
  window.__mock = control
  return control
}
