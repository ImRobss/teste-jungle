import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'

import { ApiRequestError, toApiError } from './errors'
import { DEFAULT_TIMEOUT_MS, parseTimeoutMs } from './timeout'

describe('parseTimeoutMs', () => {
  it('accepts a positive integer', () => {
    expect(parseTimeoutMs('2000')).toBe(2000)
  })

  it.each([undefined, '', '0', '-5', '1.5', 'abc'])('falls back to the default for %s', (raw) => {
    expect(parseTimeoutMs(raw)).toBe(DEFAULT_TIMEOUT_MS)
  })
})

describe('toApiError on timeout', () => {
  it('maps ECONNABORTED to a status-0 error with a timeout message', () => {
    const error = toApiError(new AxiosError('timeout exceeded', AxiosError.ECONNABORTED))
    expect(error).toBeInstanceOf(ApiRequestError)
    expect(error).toMatchObject({
      status: 0,
      code: 'UNAVAILABLE',
      message: 'A requisição demorou demais. Tente novamente.',
    })
  })
})
