import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'

import { ApiRequestError } from '@/shared/api'

/**
 * Puts the `fieldErrors` of an API failure on the form fields (focusing the first one). Anything
 * without a matching field becomes the form error (`root.server`).
 */
export function applyApiErrors<T extends FieldValues>(
  error: Error,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
) {
  const fieldErrors = error instanceof ApiRequestError ? (error.fieldErrors ?? {}) : {}
  const matches = fields.filter((field) => fieldErrors[field] !== undefined)
  matches.forEach((field, i) => {
    setError(field, { type: 'server', message: fieldErrors[field] ?? '' }, { shouldFocus: i === 0 })
  })
  if (matches.length === 0) setError('root.server', { type: 'server', message: error.message })
}
