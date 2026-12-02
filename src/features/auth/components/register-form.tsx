import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

import { ApiRequestError } from '@/shared/api'
import { RegisterRequestSchema } from '@/shared/contracts'
import { applyApiErrors } from '@/shared/lib/form-errors'
import { Button } from '@/shared/ui/button'
import { FormAlert, FormField } from '@/shared/ui/form-field'
import { Input } from '@/shared/ui/input'
import { PasswordInput } from '@/shared/ui/password-input'

import { useRegister } from '../hooks'
import { authFieldClass, authSubmitClass } from './styles'

const schema = RegisterRequestSchema.extend({
  confirmPassword: z.string().min(1, 'Confirme a senha'),
}).refine((v) => v.password === v.confirmPassword, {
  path: ['confirmPassword'],
  error: 'As senhas não são iguais',
  // Also checked while other fields are still invalid.
  when: ({ value }) =>
    z.object({ password: z.string(), confirmPassword: z.string().min(1) }).safeParse(value).success,
})

/** A conflict without `fieldErrors` still says which field it is about. */
const CONFLICT_FIELD = { EMAIL_TAKEN: 'email', USERNAME_TAKEN: 'username' } as const

export function RegisterForm() {
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { username: '', email: '', password: '', confirmPassword: '' },
  })
  const { errors } = form.formState
  const register = useRegister()
  const submit = form.handleSubmit(({ username, email, password }) => {
    if (register.isPending) return
    register.mutate(
      { username, email, password },
      {
        onError: (error) => {
          const code = error instanceof ApiRequestError && !error.fieldErrors ? error.code : null
          if (code === 'EMAIL_TAKEN' || code === 'USERNAME_TAKEN') {
            const message = error.message
            form.setError(CONFLICT_FIELD[code], { type: 'server', message }, { shouldFocus: true })
            return
          }
          applyApiErrors(error, form.setError, ['username', 'email', 'password'])
        },
      },
    )
  })

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-3">
      <FormField label="Nome de usuário" hideLabel required error={errors.username?.message}>
        {(control) => (
          <Input
            {...control}
            {...form.register('username')}
            autoComplete="username"
            autoCapitalize="none"
            placeholder="Nome de usuário"
            className={authFieldClass}
          />
        )}
      </FormField>
      <FormField label="E-mail" hideLabel required error={errors.email?.message}>
        {(control) => (
          <Input
            {...control}
            {...form.register('email')}
            type="email"
            autoComplete="email"
            placeholder="Digite seu e-mail"
            className={authFieldClass}
          />
        )}
      </FormField>
      <FormField label="Senha" hideLabel required error={errors.password?.message}>
        {(control) => (
          <PasswordInput
            {...control}
            {...form.register('password')}
            fieldName="senha"
            autoComplete="new-password"
            placeholder="Senha"
            className={authFieldClass}
          />
        )}
      </FormField>
      <FormField label="Confirmar senha" hideLabel required error={errors.confirmPassword?.message}>
        {(control) => (
          <PasswordInput
            {...control}
            {...form.register('confirmPassword')}
            fieldName="confirmação da senha"
            autoComplete="new-password"
            placeholder="Confirmar senha"
            className={authFieldClass}
          />
        )}
      </FormField>
      <FormAlert message={errors.root?.server?.message} />
      <Button type="submit" aria-disabled={register.isPending} className={authSubmitClass}>
        {register.isPending ? (
          'Criando…'
        ) : (
          <>
            <span className="md:hidden">Criar perfil</span>
            <span className="hidden md:inline">Criar conta</span>
          </>
        )}
      </Button>
    </form>
  )
}
