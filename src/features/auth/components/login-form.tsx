import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'

import { LoginRequestSchema } from '@/shared/contracts'
import { comingSoon } from '@/shared/lib/coming-soon'
import { applyApiErrors } from '@/shared/lib/form-errors'
import { Button } from '@/shared/ui/button'
import { FormAlert, FormField } from '@/shared/ui/form-field'
import { Input } from '@/shared/ui/input'
import { PasswordInput } from '@/shared/ui/password-input'

import { useLogin } from '../hooks'
import { authFieldClass, authSubmitClass } from './styles'

export function LoginForm() {
  const form = useForm({
    resolver: zodResolver(LoginRequestSchema),
    defaultValues: { email: '', password: '' },
  })
  const { errors } = form.formState
  const login = useLogin()
  const submit = form.handleSubmit((values) => {
    if (login.isPending) return
    login.mutate(values, {
      onError: (error) => applyApiErrors(error, form.setError, ['email', 'password']),
    })
  })

  return (
    <form noValidate onSubmit={(e) => void submit(e)} className="flex flex-col gap-3">
      <FormField label="E-mail" hideLabel required error={errors.email?.message}>
        {(control) => (
          <Input
            {...control}
            {...form.register('email')}
            type="email"
            autoComplete="email"
            placeholder="contato@email.com"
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
            autoComplete="current-password"
            placeholder="Senha"
            className={authFieldClass}
          />
        )}
      </FormField>
      <button
        type="button"
        onClick={() => comingSoon('Recuperar senha')}
        className="cursor-pointer self-end py-1 text-sm text-text-accent underline-offset-4 hover:underline"
      >
        Esqueceu a senha?
      </button>
      <FormAlert message={errors.root?.server?.message} />
      <Button type="submit" aria-disabled={login.isPending} className={authSubmitClass}>
        {login.isPending ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  )
}
