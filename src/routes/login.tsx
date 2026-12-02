import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { PagePlaceholder } from '@/shared/layout/page-placeholder'

const searchSchema = z.object({
  /** In-app path to return to after login. */
  redirect: z
    .string()
    .regex(/^\/(?![/\\])/)
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute('/login')({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: 'Entrar · Kurio' }] }),
  component: () => <PagePlaceholder title="Entrar" phase="fase 3" />,
})
