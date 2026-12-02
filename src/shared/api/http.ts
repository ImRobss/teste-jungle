import axios from 'axios'

import { toApiError } from './errors'
import { parseTimeoutMs } from './timeout'

/**
 * The single Axios instance (`apiClient`). All REST goes through it; features import it
 * from `@/shared/api` and pass the TanStack Query `signal` so superseded requests are
 * cancelled (out-of-order responses, PLANO §2.2).
 *
 * Errors are normalised to `ApiRequestError` (the `{ code, message, fieldErrors }`
 * envelope + status). The auth token and the 401 → login redirect are added in phase 3.
 * No mock data here: MSW intercepts at the network layer.
 */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  timeout: parseTimeoutMs(import.meta.env.VITE_API_TIMEOUT_MS),
  headers: { Accept: 'application/json' },
})

apiClient.interceptors.response.use(undefined, (error: unknown) =>
  Promise.reject(toApiError(error)),
)
