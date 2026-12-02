import { z } from 'zod'

import { IdSchema, IsoDateSchema } from './common'

export const UsernameSchema = z
  .string()
  .trim()
  .min(3, 'Use pelo menos 3 caracteres')
  .max(24, 'Use no máximo 24 caracteres')
  .regex(/^[a-z0-9._]+$/, 'Use apenas letras minúsculas, números, ponto e sublinhado')

export const EmailSchema = z.string().trim().toLowerCase().pipe(z.email('E-mail inválido'))

export const PasswordSchema = z
  .string()
  .min(8, 'A senha precisa ter pelo menos 8 caracteres')
  .max(72, 'A senha pode ter no máximo 72 caracteres')
  .regex(/[A-Za-z]/, 'Inclua pelo menos uma letra')
  .regex(/\d/, 'Inclua pelo menos um número')

export const UserSchema = z.object({
  id: IdSchema,
  username: z.string(),
  displayName: z.string(),
  email: z.string(),
  avatarUrl: z.string().nullable(),
})
export type User = z.infer<typeof UserSchema>

/** POST /auth/register */
export const RegisterRequestSchema = z.object({
  username: UsernameSchema,
  email: EmailSchema,
  password: PasswordSchema,
})
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>

/** POST /auth/login */
export const LoginRequestSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1, 'Informe a senha'),
})
export type LoginRequest = z.infer<typeof LoginRequestSchema>

/** Response of register/login: bearer token for `Authorization` and the socket handshake. */
export const AuthResponseSchema = z.object({
  token: z.string().min(1),
  expiresAt: IsoDateSchema,
  user: UserSchema,
})
export type AuthResponse = z.infer<typeof AuthResponseSchema>

/** GET /auth/session (401 SESSION_EXPIRED / UNAUTHENTICATED when invalid). */
export const SessionResponseSchema = z.object({
  expiresAt: IsoDateSchema,
  user: UserSchema,
})
export type SessionResponse = z.infer<typeof SessionResponseSchema>
