import type { ApiError, ApiErrorCode } from '@/shared/contracts'

/** Thrown by db operations and handlers; converted to the error envelope by `withScenario`. */
export class MockHttpError extends Error {
  readonly status: number
  readonly body: ApiError

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    extra: { fieldErrors?: Record<string, string>; details?: unknown } = {},
  ) {
    super(message)
    this.status = status
    this.body = { code, message, ...extra }
  }
}

export const notFound = (what = 'Recurso') =>
  new MockHttpError(404, 'NOT_FOUND', `${what} não encontrado.`)
