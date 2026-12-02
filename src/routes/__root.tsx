import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, HeadContent, Outlet } from '@tanstack/react-router'
import { lazy, Suspense } from 'react'

import { MobileTabBar } from '@/shared/layout/mobile-tab-bar'
import { SiteFooter } from '@/shared/layout/site-footer'
import { SiteHeader } from '@/shared/layout/site-header'
import { RealtimeProvider } from '@/shared/realtime/provider'
import { Toaster } from '@/shared/ui/sonner'

export interface RouterContext {
  queryClient: QueryClient
}

// Devtools only in dev; tree-shaken from the production bundle.
const Devtools = import.meta.env.DEV
  ? lazy(() => import('@/app/devtools').then((m) => ({ default: m.Devtools })))
  : () => null

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
})

function RootLayout() {
  return (
    <>
      <HeadContent />
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Pular para o conteúdo
      </a>
      <div className="flex min-h-dvh flex-col">
        <SiteHeader />
        <main id="conteudo" tabIndex={-1} className="flex-1 outline-none">
          <Outlet />
        </main>
        <SiteFooter />
      </div>
      <MobileTabBar />
      {/* Guest socket for now; phase 3 passes the authenticated session (token + userId). */}
      <RealtimeProvider session={null} />
      <Toaster />
      <Suspense>
        <Devtools />
      </Suspense>
    </>
  )
}
