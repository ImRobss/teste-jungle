import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import { MockPanel } from './panel'

const HIDE_KEY = 'kurio:mock:devtools'

/**
 * Mounts the floating scenario panel in its own React root (outside the app tree).
 * Hidden with `?devtools=0` (persisted) — used by visual regression — and back with `?devtools=1`.
 */
export function mountDevtools() {
  try {
    const flag = new URL(window.location.href).searchParams.get('devtools')
    if (flag === '0') localStorage.setItem(HIDE_KEY, 'hidden')
    if (flag === '1') localStorage.removeItem(HIDE_KEY)
    if (localStorage.getItem(HIDE_KEY) === 'hidden') return
  } catch {
    // storage blocked: show the panel
  }
  const host = document.createElement('div')
  host.id = 'kurio-mock-devtools'
  document.body.appendChild(host)
  createRoot(host).render(
    <StrictMode>
      <MockPanel />
    </StrictMode>,
  )
}
