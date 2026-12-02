import { z } from 'zod'

import {
  ChangePasswordRequestSchema,
  UpdateProfileRequestSchema,
  type Profile,
  type UpdateProfileRequest,
} from '@/shared/contracts'
import { ensBase, EnsBaseSchema, ensName } from '@/shared/lib/ens'

const fields = UpdateProfileRequestSchema.shape
const empty = z.literal('')

interface PasswordValues {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

const PasswordValuesSchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string(),
  confirmPassword: z.string(),
})

/** The password block only counts when one of its fields is filled. */
export function wantsPassword(v: PasswordValues) {
  return [v.currentPassword, v.newPassword, v.confirmPassword].some(Boolean)
}

/** One form, as in Figma: profile data + password. */
export const ProfileFormSchema = z
  .object({
    displayName: fields.displayName,
    username: fields.username,
    email: fields.email,
    ensName: empty.or(EnsBaseSchema),
    walletNickname: empty.or(fields.walletNickname.unwrap()),
    ...PasswordValuesSchema.shape,
  })
  .check(
    z.superRefine(
      (v: PasswordValues, ctx) => {
        if (!wantsPassword(v)) return
        const parsed = ChangePasswordRequestSchema.safeParse(v)
        for (const issue of parsed.error?.issues ?? []) {
          ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message })
        }
        if (v.newPassword !== v.confirmPassword) {
          ctx.addIssue({
            code: 'custom',
            path: ['confirmPassword'],
            message: 'As senhas não são iguais',
          })
        }
      },
      // Also checked while the profile fields are still invalid.
      { when: ({ value }) => PasswordValuesSchema.safeParse(value).success },
    ),
  )

export type ProfileFormInput = z.input<typeof ProfileFormSchema>
export type ProfileFormValues = z.output<typeof ProfileFormSchema>

export function toProfileForm(p: Profile): ProfileFormInput {
  return {
    displayName: p.displayName,
    username: p.username,
    email: p.email,
    ensName: ensBase(p.ensName),
    walletNickname: p.walletNickname ?? '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  }
}

export function toProfileRequest(v: ProfileFormValues): UpdateProfileRequest {
  return {
    displayName: v.displayName,
    username: v.username,
    email: v.email,
    ensName: v.ensName === '' ? null : ensName(v.ensName),
    walletNickname: v.walletNickname === '' ? null : v.walletNickname,
  }
}
