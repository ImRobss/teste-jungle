import { isAxiosError, isCancel } from 'axios'

import { ApiErrorSchema, type ApiError } from '@/shared/contracts'

/** Error thrown by API functions: the standard envelope plus the HTTP status (0 = network). */
export class ApiRequestError extends Error {
  readonly status: number
  readonly code: ApiError['code']
  readonly fieldErrors: Record<string, string> | undefined
  readonly details: unknown

  constructor(status: number, body: ApiError) {
    super(body.message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = body.code
    this.fieldErrors = body.fieldErrors
    this.details = body.details
  }
}

/** Maps any Axios failure to `ApiRequestError`. Cancellations are rethrown untouched. */
export function toApiError(error: unknown): Error {
  if (isCancel(error)) return error instanceof Error ? error : new Error('canceled')
  if (!isAxiosError(error)) return error instanceof Error ? error : new Error(String(error))
  if (!error.response) {
    return new ApiRequestError(0, {
      code: 'UNAVAILABLE',
      message:
        error.code === 'ECONNABORTED'
          ? 'A requisição demorou demais. Tente novamente.'
          : 'Sem conexão com o servidor. Verifique sua internet e tente novamente.',
    })
  }
  const parsed = ApiErrorSchema.safeParse(error.response.data)
  return new ApiRequestError(
    error.response.status,
    parsed.success
      ? parsed.data
      : { code: 'UNAVAILABLE', message: 'Resposta inesperada do servidor.' },
  )
}
