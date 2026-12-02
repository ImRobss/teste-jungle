import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'

import { apiClient } from '@/shared/api'
import { apiPaths } from '@/shared/contracts'

import { endSession } from './lifecycle'
import { askBeforeLogout } from './logout-guard'

const LOGOUT_TIMEOUT_MS = 4000

/** Leaves this device even when the API does not answer: the user asked to be logged out. */
export function useLogout() {
  const qc = useQueryClient()
  const router = useRouter()
  const mutation = useMutation({
    mutationFn: () => apiClient.post(apiPaths.logout, undefined, { timeout: LOGOUT_TIMEOUT_MS }),
    onSettled: async (_data, error) => {
      // Leave the private route first, so its guard does not send the user to the login.
      await router.navigate({ to: '/' })
      endSession(qc)
      document.getElementById('conteudo')?.focus()
      if (error) {
        toast.warning('Você saiu deste dispositivo.', {
          description: 'O servidor não respondeu e a sessão pode levar até 2 horas para expirar.',
        })
      } else {
        toast.success('Você saiu da sua conta.')
      }
    },
  })
  return { logout: () => askBeforeLogout(() => mutation.mutate()), pending: mutation.isPending }
}
