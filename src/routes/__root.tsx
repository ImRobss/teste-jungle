import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import {
  createRootRouteWithContext,
  HeadContent,
  Outlet,
  useLocation,
  useRouter,
} from '@tanstack/react-router'
import { Fragment, lazy, Suspense, useEffect } from 'react'

import { useCartRefs } from '@/features/cart/hooks'
import { LogoutWarning } from '@/features/orders/components/logout-warning'
import { useRealtimeFeedback } from '@/features/orders/use-realtime-feedback'
import { MobileTabBar } from '@/shared/layout/mobile-tab-bar'
import { SessionErrorBanner } from '@/shared/layout/session-error-banner'
import { SiteFooter } from '@/shared/layout/site-footer'
import { SiteHeader } from '@/shared/layout/site-header'
import { RealtimeProvider } from '@/shared/realtime/provider'
import { useSession, useSessionEpoch, watchOtherTabs } from '@/shared/session'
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
  const { session } = useSession()
  const epoch = useSessionEpoch()
  const qc = useQueryClient()
  const router = useRouter()
  useEffect(() => watchOtherTabs(qc, () => void router.invalidate()), [qc, router])
  // The detail screen has its own bottom bar on phones (Figma), instead of the tab bar.
  const isDetail = useLocation({ select: (l) => l.pathname.startsWith('/nft/') })
  const cart = useCartRefs()
  const feedback = useRealtimeFeedback(session?.user.id ?? null, cart)
  return (
    <>
      <HeadContent />
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Pular para o conteúdo
      </a>
      <Fragment key={epoch}>
        <div className="flex min-h-dvh flex-col">
          <SiteHeader cartCount={cart?.reduce((total, l) => total + l.quantity, 0)} />
          <SessionErrorBanner />
          <main id="conteudo" tabIndex={-1} className="flex-1 outline-none">
            <Outlet />
          </main>
          <SiteFooter />
        </div>
        {session ? <LogoutWarning userId={session.user.id} /> : null}
        {isDetail ? null : <MobileTabBar />}
        <RealtimeProvider
          session={session && { token: session.token, userId: session.user.id }}
          {...feedback}
        />
      </Fragment>
      <Toaster />
      <Suspense>
        <Devtools />
      </Suspense>
    </>
  )
}
