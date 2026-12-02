import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import type { Profile } from '@/shared/contracts'
import { applyApiErrors } from '@/shared/lib/form-errors'
import type { Session } from '@/shared/session'
import { Button } from '@/shared/ui/button'
import { EnsInput } from '@/shared/ui/ens-input'
import { fieldClass } from '@/shared/ui/field-class'
import { FormAlert, FormField } from '@/shared/ui/form-field'
import { Input } from '@/shared/ui/input'
import { PasswordInput } from '@/shared/ui/password-input'

import { useChangePassword, useUpdateProfile } from '../hooks'
import {
  ProfileFormSchema,
  toProfileForm,
  toProfileRequest,
  wantsPassword,
  type ProfileFormInput,
  type ProfileFormValues,
} from '../schema'
import { AvatarField } from './avatar-field'

const PROFILE_FIELDS = ['displayName', 'username', 'email', 'ensName', 'walletNickname'] as const
const PASSWORD_FIELDS = ['currentPassword', 'newPassword', 'confirmPassword'] as const

const asError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)))

export function ProfileForm({ session, profile }: { session: Session; profile: Profile }) {
  const form = useForm<ProfileFormInput, unknown, ProfileFormValues>({
    resolver: zodResolver(ProfileFormSchema),
    // A background refetch updates the fields the user has not touched.
    values: toProfileForm(profile),
    resetOptions: { keepDirtyValues: true, keepErrors: true },
  })
  const { errors, dirtyFields } = form.formState
  const update = useUpdateProfile(session)
  const password = useChangePassword()
  const pending = update.isPending || password.isPending

  async function save(values: ProfileFormValues) {
    if (pending) return
    const changesProfile = PROFILE_FIELDS.some((field) => dirtyFields[field])
    const changesPassword = wantsPassword(values)
    if (!changesProfile && !changesPassword) {
      toast('Nenhuma alteração para salvar.')
      return
    }
    // Two requests: one may be saved and the other refused, and each says so.
    if (changesProfile) {
      try {
        const saved = toProfileForm(await update.mutateAsync(toProfileRequest(values)))
        for (const field of PROFILE_FIELDS) form.resetField(field, { defaultValue: saved[field] })
        toast.success('Perfil atualizado.')
      } catch (error) {
        applyApiErrors(asError(error), form.setError, PROFILE_FIELDS)
        return
      }
    }
    if (changesPassword) {
      try {
        const { currentPassword, newPassword } = values
        await password.mutateAsync({ currentPassword, newPassword })
        for (const field of PASSWORD_FIELDS) form.resetField(field, { defaultValue: '' })
        toast.success('Senha alterada.')
      } catch (error) {
        applyApiErrors(asError(error), form.setError, PASSWORD_FIELDS)
      }
    }
  }

  return (
    <form noValidate onSubmit={(e) => void form.handleSubmit(save)(e)}>
      <div className="grid gap-x-7 gap-y-7 md:grid-cols-2">
        <FormField label="Nome de exibição" required error={errors.displayName?.message}>
          {(control) => (
            <Input
              {...control}
              {...form.register('displayName')}
              autoComplete="name"
              maxLength={40}
              className={fieldClass}
            />
          )}
        </FormField>
        <FormField label="Nome de usuário" required error={errors.username?.message}>
          {(control) => (
            <Input
              {...control}
              {...form.register('username')}
              autoComplete="username"
              autoCapitalize="none"
              className={fieldClass}
            />
          )}
        </FormField>
        <FormField label="E-mail" required error={errors.email?.message}>
          {(control) => (
            <Input
              {...control}
              {...form.register('email')}
              type="email"
              autoComplete="email"
              className={fieldClass}
            />
          )}
        </FormField>
        <FormField label="Nome ENS" error={errors.ensName?.message}>
          {(control) => <EnsInput {...control} {...form.register('ensName')} />}
        </FormField>
        <FormField label="Apelido da carteira" error={errors.walletNickname?.message}>
          {(control) => (
            <Input
              {...control}
              {...form.register('walletNickname')}
              maxLength={40}
              className={fieldClass}
            />
          )}
        </FormField>
        <AvatarField session={session} avatarUrl={profile.avatarUrl} />
      </div>

      <div className="mt-9 flex flex-col gap-6 md:max-w-[calc(50%-14px)]">
        <h2 className="text-base font-bold">Alterar senha</h2>
        <FormField label="Senha atual" error={errors.currentPassword?.message}>
          {(control) => (
            <PasswordInput
              {...control}
              {...form.register('currentPassword')}
              fieldName="a senha em uso"
              autoComplete="current-password"
              className={fieldClass}
            />
          )}
        </FormField>
        <FormField label="Nova senha" error={errors.newPassword?.message}>
          {(control) => (
            <PasswordInput
              {...control}
              {...form.register('newPassword')}
              fieldName="a senha escolhida"
              autoComplete="new-password"
              className={fieldClass}
            />
          )}
        </FormField>
        <FormField label="Confirmar nova senha" error={errors.confirmPassword?.message}>
          {(control) => (
            <PasswordInput
              {...control}
              {...form.register('confirmPassword')}
              fieldName="a confirmação da senha"
              autoComplete="new-password"
              className={fieldClass}
            />
          )}
        </FormField>
        <FormAlert message={errors.root?.server?.message} />
        <Button type="submit" aria-disabled={pending} className="w-[131px] font-bold">
          {pending ? 'Salvando…' : 'Salvar'}
        </Button>
      </div>
    </form>
  )
}
