import { createFileRoute } from '@tanstack/react-router'

import { RegisterForm } from '@/features/auth/components/register-form'

export const Route = createFileRoute('/_auth/cadastro')({
  head: () => ({ meta: [{ title: 'Criar conta · Kurio' }] }),
  component: RegisterForm,
})
