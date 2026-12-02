import { createRouter } from '@tanstack/react-router'

import { queryClient } from '@/app/query-client'
import { parseSearch, stringifySearch } from '@/app/search-params'
import { NotFoundPage } from '@/shared/layout/not-found-page'
import { RouteErrorPage } from '@/shared/layout/route-error-page'
import { routeTree } from '@/routeTree.gen'

export const router = createRouter({
  routeTree,
  context: { queryClient },
  defaultPreload: 'intent',
  // Let TanStack Query own data freshness; the router just triggers loaders.
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
  parseSearch,
  stringifySearch,
  defaultNotFoundComponent: NotFoundPage,
  defaultErrorComponent: RouteErrorPage,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
