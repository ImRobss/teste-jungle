import { createFileRoute, Outlet, useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { toast } from 'sonner'

import { requireSession, useSession } from '@/shared/session'

/** Every private route lives under this layout. */
export const Route = createFileRoute('/_private')({
  beforeLoad: ({ context: { queryClient }, location }) =>
    requireSession(queryClient, location.href),
  component: PrivateLayout,
})

function PrivateLayout() {
  const { session, status } = useSession()
  const router = useRouter()
  const ended = status === 'ready' && session === null
  // The session ended while the page was open: the guard runs again and keeps the way back.
  useEffect(() => {
    if (!ended) return
    toast.warning('Sua sessão terminou.', {
      id: 'session-ended',
      description: 'Entre novamente para continuar de onde parou.',
    })
    void router.invalidate()
  }, [ended, router])
  return session ? <Outlet /> : null
}
