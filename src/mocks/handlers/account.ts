import { http } from 'msw'

import {
  apiPaths,
  AvatarRequestSchema,
  ChangePasswordRequestSchema,
  CreateWalletRequestSchema,
  OkResponseSchema,
  ProfileSchema,
  UpdateProfileRequestSchema,
  UpdateWalletRequestSchema,
  WalletSchema,
  WalletsResponseSchema,
} from '@/shared/contracts'

import { db } from '../db'
import { api, body, json, param, requireUser, withScenario } from './utils'

export const profileHandlers = [
  http.get(
    api(apiPaths.profile),
    withScenario(({ request }) => json(ProfileSchema, db.profile(requireUser(request).user.id))),
  ),
  http.patch(
    api(apiPaths.profile),
    withScenario(async ({ request }) => {
      const { user } = requireUser(request)
      const input = await body(request, UpdateProfileRequestSchema)
      return json(ProfileSchema, db.updateProfile(user.id, input))
    }),
  ),
  http.post(
    api(apiPaths.avatar),
    withScenario(async ({ request }) => {
      const { user } = requireUser(request)
      const input = await body(request, AvatarRequestSchema)
      return json(ProfileSchema, db.setAvatar(user.id, input.dataUrl))
    }),
  ),
  http.post(
    api(apiPaths.password),
    withScenario(async ({ request }) => {
      const { user } = requireUser(request)
      const input = await body(request, ChangePasswordRequestSchema)
      await db.changePassword(user.id, input.currentPassword, input.newPassword)
      return json(OkResponseSchema, { ok: true })
    }),
  ),
]

export const walletHandlers = [
  http.get(
    api(apiPaths.wallets),
    withScenario(({ request }) =>
      json(WalletsResponseSchema, { items: db.wallets(requireUser(request).user.id) }),
    ),
  ),
  http.post(
    api(apiPaths.wallets),
    withScenario(async ({ request }) => {
      const { user } = requireUser(request)
      const input = await body(request, CreateWalletRequestSchema)
      return json(WalletSchema, db.createWallet(user.id, input), 201)
    }),
  ),
  http.patch(
    api('/wallets/:id'),
    withScenario(async (info) => {
      const { user } = requireUser(info.request)
      const input = await body(info.request, UpdateWalletRequestSchema)
      return json(WalletSchema, db.updateWallet(user.id, param(info, 'id'), input))
    }),
  ),
]
