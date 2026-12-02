import { test as base, expect, type Page } from '@playwright/test'

import type { MockControl } from '../src/mocks/control'

type Patch = Parameters<MockControl['updateNft']>[1]

/**
 * Typed wrappers around `window.__mock` (the mock control API). They only drive the mock
 * db/scenario/socket; assertions are always made on the UI.
 */
function createMockControl(page: Page) {
  return {
    reset: (scenario = 'default') => page.evaluate(async (s) => window.__mock?.reset(s), scenario),
    setScenario: (name: string) => page.evaluate((n) => window.__mock?.setScenario(n), name),
    updateNft: (id: string, patch: Patch) =>
      page.evaluate(([i, p]) => window.__mock?.updateNft(i, p), [id, patch] as const),
    getNft: (id: string) => page.evaluate((i) => window.__mock?.getNft(i), id),
    emitDuplicate: (eventId?: string) =>
      page.evaluate((e) => window.__mock?.emitDuplicate(e), eventId),
    emitStale: (nftId: string) => page.evaluate((i) => window.__mock?.emitStale(i), nftId),
    dropConnection: () => page.evaluate(() => window.__mock?.dropConnection()),
    restoreConnection: () => page.evaluate(() => window.__mock?.restoreConnection()),
    connections: () => page.evaluate(() => window.__mock?.connections() ?? []),
    settleOrder: (orderId: string, outcome: 'confirm' | 'reject') =>
      page.evaluate(([i, o]) => window.__mock?.settleOrder(i, o), [orderId, outcome] as const),
    expireSessions: () => page.evaluate(() => window.__mock?.expireSessions()),
    /** Session created in the mock db + token stored, then a reload to boot logged in. */
    loginAs: async (email: string) => {
      await page.evaluate((e) => {
        const auth = window.__mock?.login(e)
        if (auth) localStorage.setItem('kurio:session:token', auth.token)
      }, email)
      await page.reload()
      await page.waitForFunction(() => window.__mock?.ready === true)
    },
    state: () => page.evaluate(() => window.__mock?.state()),
  }
}

export type MockFixture = ReturnType<typeof createMockControl>

export const test = base.extend<{ mock: MockFixture }>({
  mock: async ({ page }, use) => {
    // Clean storage once per test (not on reloads, which must keep the persisted mock db),
    // and hide the floating dev panel so it never overlaps the UI under test.
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('e2e:init')) {
        localStorage.clear()
        sessionStorage.setItem('e2e:init', '1')
      }
      localStorage.setItem('kurio:mock:devtools', 'hidden')
    })
    await page.goto('/?scenario=default')
    await page.waitForFunction(() => window.__mock?.ready === true)
    const mock = createMockControl(page)
    await mock.reset('default')
    await use(mock)
  },
})

export { expect }
