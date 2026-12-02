import { z } from 'zod'

/**
 * Standard error envelope for every non-2xx response.
 *
 * | HTTP | code |
 * |---|---|
 * | 400 / 422 | VALIDATION, INVALID_CREDENTIALS, COUPON_INVALID, COUPON_EXPIRED |
 * | 401 | UNAUTHENTICATED, SESSION_EXPIRED |
 * | 403 | FORBIDDEN |
 * | 404 | NOT_FOUND |
 * | 409 | CONFLICT, AVAILABILITY, IDEMPOTENCY, EMAIL_TAKEN, USERNAME_TAKEN, QUOTE_STALE, WALLET_REJECTED |
 * | 503 | UNAVAILABLE |
 */
export const API_ERROR_CODES = [
  'VALIDATION',
  'INVALID_CREDENTIALS',
  'COUPON_INVALID',
  'COUPON_EXPIRED',
  'UNAUTHENTICATED',
  'SESSION_EXPIRED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'AVAILABILITY',
  'IDEMPOTENCY',
  'EMAIL_TAKEN',
  'USERNAME_TAKEN',
  'QUOTE_STALE',
  'WALLET_REJECTED',
  'UNAVAILABLE',
] as const

export const ApiErrorCodeSchema = z.enum(API_ERROR_CODES)
export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>

export const ApiErrorSchema = z.object({
  code: ApiErrorCodeSchema,
  message: z.string(),
  /** Field path → message, ready for react-hook-form `setError`. */
  fieldErrors: z.record(z.string(), z.string()).optional(),
  /** Extra structured data, e.g. the price/availability diff of QUOTE_STALE. */
  details: z.unknown().optional(),
})
export type ApiError = z.infer<typeof ApiErrorSchema>
