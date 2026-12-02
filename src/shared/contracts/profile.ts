import { z } from 'zod'

import { EmailSchema, PasswordSchema, UsernameSchema } from './auth'
import { IdSchema, VersionSchema } from './common'

export const EnsNameSchema = z
  .string()
  .trim()
  .regex(/^[a-z0-9-]{3,}\.eth$/, 'Nome ENS deve terminar em .eth')

/** GET /profile */
export const ProfileSchema = z.object({
  id: IdSchema,
  displayName: z.string(),
  username: z.string(),
  email: z.string(),
  ensName: z.string().nullable(),
  walletNickname: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  version: VersionSchema,
})
export type Profile = z.infer<typeof ProfileSchema>

/** PATCH /profile: 409 USERNAME_TAKEN / EMAIL_TAKEN, 422 VALIDATION. */
export const UpdateProfileRequestSchema = z.object({
  displayName: z.string().trim().min(2, 'Informe o nome de exibição').max(40),
  username: UsernameSchema,
  email: EmailSchema,
  ensName: EnsNameSchema.nullable(),
  walletNickname: z.string().trim().min(2, 'Informe o apelido da carteira').max(40).nullable(),
})
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>

export const AVATAR_MAX_BYTES = 1_000_000

/**
 * POST /profile/avatar: image as data URL (png/jpeg/webp, ≤ 1 MB decoded).
 * `dataUrl: null` removes the avatar.
 */
export const AvatarRequestSchema = z.object({
  dataUrl: z
    .string()
    .regex(
      /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/,
      'Envie uma imagem PNG, JPEG ou WebP',
    )
    .refine((s) => Math.floor(((s.length - s.indexOf(',') - 1) * 3) / 4) <= AVATAR_MAX_BYTES, {
      error: 'A imagem pode ter no máximo 1 MB',
    })
    .nullable(),
})
export type AvatarRequest = z.infer<typeof AvatarRequestSchema>

/** POST /profile/password: 422 with fieldErrors.currentPassword when it does not match. */
export const ChangePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1, 'Informe a senha atual'),
  newPassword: PasswordSchema,
})
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>

export const OkResponseSchema = z.object({ ok: z.literal(true) })
