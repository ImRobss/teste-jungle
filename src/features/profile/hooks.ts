import { useMutation, useQueryClient } from '@tanstack/react-query'

import type { Profile } from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'
import { isCurrentSession, type Session } from '@/shared/session'

import { changePassword, setAvatar, updateProfile } from './api'

/** The answer is the new profile. The session carries name and avatar, so it is refreshed too. */
function useSaveProfile(session: Session) {
  const qc = useQueryClient()
  return async (profile: Profile) => {
    const queryKey = queryKeys.user(session.user.id).profile()
    // A refetch already in flight holds the previous data.
    await qc.cancelQueries({ queryKey })
    if (!isCurrentSession(session)) return
    qc.setQueryData(queryKey, profile)
    void qc.invalidateQueries({ queryKey: queryKeys.session() })
  }
}

export function useUpdateProfile(session: Session) {
  const onSuccess = useSaveProfile(session)
  return useMutation({ mutationFn: updateProfile, onSuccess })
}

export function useSetAvatar(session: Session) {
  const onSuccess = useSaveProfile(session)
  return useMutation({ mutationFn: setAvatar, onSuccess })
}

export function useChangePassword() {
  return useMutation({ mutationFn: changePassword })
}
