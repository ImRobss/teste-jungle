import type { QueryClient } from '@tanstack/react-query'
import { redirect } from '@tanstack/react-router'

import { sessionQuery } from './index'

/** `beforeLoad` of private routes: visitors go to the login and come back to `href` afterwards. */
export async function requireSession(qc: QueryClient, href: string) {
  const session = await qc.query({ ...sessionQuery(), staleTime: 'static' })
  if (!session) redirect({ to: '/login', search: { redirect: href }, throw: true })
}
