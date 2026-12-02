import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'

import { startSession, type Session } from '@/shared/session'

import { login, register } from './api'

const route = getRouteApi('/_auth')

/** Starts the session and goes back to where the user was. */
function useEnter() {
  const qc = useQueryClient()
  const router = useRouter()
  const { redirect } = route.useSearch()
  return async (session: Session) => {
    await startSession(qc, session)
    // Replaces the login in the history: "back" must not land on it.
    router.history.replace(redirect ?? '/')
    toast.success(`Olá, ${session.user.displayName}!`)
  }
}

export function useLogin() {
  const enter = useEnter()
  return useMutation({ mutationFn: login, onSuccess: enter })
}

export function useRegister() {
  const enter = useEnter()
  return useMutation({ mutationFn: register, onSuccess: enter })
}

/** Closing the dialog: back to the page it came from, unless that page needs a session. */
export function useCloseAuth() {
  const router = useRouter()
  const { redirect } = route.useSearch()
  return () => {
    const isPrivate =
      redirect !== undefined &&
      router
        .matchRoutes(new URL(redirect, window.location.origin).pathname, {})
        .some((m) => m.routeId.startsWith('/_private'))
    router.history.replace(redirect === undefined || isPrivate ? '/' : redirect)
  }
}
