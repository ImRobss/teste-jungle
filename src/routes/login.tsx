import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { PagePlaceholder } from '@/shared/layout/page-placeholder'
import { isSafeRedirect } from '@/shared/lib/safe-redirect'

const searchSchema = z.object({
  /** In-app path to return to after login. */
  redirect: z.string().refine(isSafeRedirect).optional().catch(undefined),
})

export const Route = createFileRoute('/login')({
  validateSearch: searchSchema,
  head: () => ({ meta: [{ title: 'Entrar · Kurio' }] }),
  component: () => <PagePlaceholder title="Entrar" phase="fase 3" />,
})
