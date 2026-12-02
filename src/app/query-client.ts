import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'

import { ApiRequestError } from '@/shared/api'
import { queryKeys } from '@/shared/query/keys'

/** Any 401 means the session may be over: revalidate it (the session query drops it). */
function onError(error: unknown) {
  if (error instanceof ApiRequestError && error.status === 401) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.session() })
  }
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      // Only transient failures are worth retrying: a 4xx answers the same thing again.
      retry: (failures, error) =>
        failures < 1 &&
        !(error instanceof ApiRequestError && error.status >= 400 && error.status < 500),
      refetchOnWindowFocus: false,
    },
    mutations: { retry: 0 },
  },
})
