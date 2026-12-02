import { apiClient } from '@/shared/api'
import {
  apiPaths,
  AuthResponseSchema,
  type LoginRequest,
  type RegisterRequest,
} from '@/shared/contracts'
import type { Session } from '@/shared/session'

async function authenticate(path: string, body: LoginRequest | RegisterRequest): Promise<Session> {
  const res = await apiClient.post(path, body)
  const { token, user } = AuthResponseSchema.parse(res.data)
  return { token, user }
}

export const login = (body: LoginRequest) => authenticate(apiPaths.login, body)
export const register = (body: RegisterRequest) => authenticate(apiPaths.register, body)
