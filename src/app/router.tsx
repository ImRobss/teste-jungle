import { createRouter } from '@tanstack/react-router'

import { queryClient } from '@/app/query-client'
import { NotFoundPage } from '@/shared/layout/not-found-page'
import { routeTree } from '@/routeTree.gen'

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  // Let TanStack Query own data freshness; the router just triggers loaders.
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
  defaultNotFoundComponent: NotFoundPage,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
