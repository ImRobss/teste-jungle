import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { queryClient } from '@/app/query-client'
import { router } from '@/app/router'

import './index.css'

/**
 * Mocks are on unless VITE_ENABLE_MOCKS is explicitly "false" — including the production
 * build/deploy, which has no real backend. They start before the first render so no
 * request or socket escapes to the network.
 */
async function enableMocks() {
  if (import.meta.env.VITE_ENABLE_MOCKS === 'false') return
  const { startMocks } = await import('./mocks/browser')
  await startMocks()
}

async function bootstrap() {
  const root = document.getElementById('root')
  if (!root) throw new Error('#root not found')
  await enableMocks()
  createRoot(root).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  )
}

void bootstrap()
