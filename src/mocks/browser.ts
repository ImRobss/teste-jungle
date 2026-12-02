import { setupWorker } from 'msw/browser'

import { applyScenario, installControl } from './control'
import { db } from './db'
import { handlers } from './handlers'
import { scenarios } from './scenarios'
import { socketHandlers, startSocketRelay } from './socket'

/**
 * Boots the mock layer. Called (and awaited) by src/main.tsx before the first render,
 * only when VITE_ENABLE_MOCKS is not "false". Also runs in the production build/deploy.
 */
export async function startMocks(): Promise<void> {
  await db.init()
  scenarios.init(applyScenario)
  startSocketRelay()

  const worker = setupWorker(...handlers, ...socketHandlers)
  await worker.start({
    onUnhandledRequest: 'bypass',
    quiet: import.meta.env.PROD,
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  })

  installControl()

  // The dev panel is a separate chunk and React root; it never blocks the app render.
  void import('./devtools').then((m) => {
    m.mountDevtools()
  })
}
