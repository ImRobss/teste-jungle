import { z } from 'zod'

/** Forms edit the name without `.eth`; the API speaks the full name. */
export const EnsBaseSchema = z
  .string()
  .trim()
  .toLowerCase()
  .transform((s) => s.replace(/\.eth$/, ''))
  .pipe(
    z.string().regex(/^[a-z0-9-]{3,}$/, 'Use pelo menos 3 letras sem acento, números ou hífens'),
  )

export const ensBase = (name: string | null) => name?.replace(/\.eth$/, '') ?? ''
export const ensName = (base: string) => `${base}.eth`
