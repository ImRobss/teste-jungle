import axios from 'axios'

import { sessionToken } from '@/shared/session/token'

import { toApiError } from './errors'
import { parseTimeoutMs } from './timeout'

/**
 * The single Axios instance (`apiClient`). All REST goes through it; features import it
 * from `@/shared/api` and pass the TanStack Query `signal` so superseded requests are
 * cancelled (out-of-order responses, PLANO §2.2).
 *
 * Errors are normalised to `ApiRequestError` (the `{ code, message, fieldErrors }`
 * envelope + status). A 401 revalidates the session (src/app/query-client.ts) and the private
 * routes send the user to the login.
 * No mock data here: MSW intercepts at the network layer.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: parseTimeoutMs(import.meta.env.VITE_API_TIMEOUT_MS),
  headers: { Accept: 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  const token = sessionToken.get()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

apiClient.interceptors.response.use(undefined, (error: unknown) =>
  Promise.reject(toApiError(error)),
)
