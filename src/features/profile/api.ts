import { queryOptions } from '@tanstack/react-query'

import { apiClient } from '@/shared/api'
import {
  apiPaths,
  OkResponseSchema,
  ProfileSchema,
  type AvatarRequest,
  type ChangePasswordRequest,
  type UpdateProfileRequest,
} from '@/shared/contracts'
import { queryKeys } from '@/shared/query/keys'

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.user(userId).profile(),
    queryFn: async ({ signal }) => {
      const res = await apiClient.get(apiPaths.profile, { signal })
      return ProfileSchema.parse(res.data)
    },
  })

export async function updateProfile(body: UpdateProfileRequest) {
  const res = await apiClient.patch(apiPaths.profile, body)
  return ProfileSchema.parse(res.data)
}

export async function setAvatar(body: AvatarRequest) {
  const res = await apiClient.post(apiPaths.avatar, body)
  return ProfileSchema.parse(res.data)
}

export async function changePassword(body: ChangePasswordRequest) {
  const res = await apiClient.post(apiPaths.password, body)
  return OkResponseSchema.parse(res.data)
}
