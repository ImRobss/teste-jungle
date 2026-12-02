import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'

import { AuthLayout } from '@/features/auth/components/auth-layout'
import { isSafeRedirect } from '@/shared/lib/safe-redirect'
import { sessionQuery } from '@/shared/session'

const searchSchema = z.object({
  /** In-app path to return to after login. */
  redirect: z.string().refine(isSafeRedirect).optional().catch(undefined),
})

export const Route = createFileRoute('/_auth')({
  validateSearch: searchSchema,
  beforeLoad: async ({ context: { queryClient }, search }) => {
    // A failed check is not a session: the form stays available.
    const session = await queryClient
      .query({ ...sessionQuery(), staleTime: 'static' })
      .catch(() => null)
    if (session) redirect({ href: search.redirect ?? '/', throw: true })
  },
  component: AuthLayout,
})
