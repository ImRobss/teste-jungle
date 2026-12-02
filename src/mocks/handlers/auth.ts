import { http, HttpResponse } from 'msw'

import {
  apiPaths,
  AuthResponseSchema,
  LoginRequestSchema,
  RegisterRequestSchema,
  SessionResponseSchema,
} from '@/shared/contracts'

import { db } from '../db'
import { api, body, json, requireUser, withScenario } from './utils'

export const authHandlers = [
  http.post(
    api(apiPaths.register),
    withScenario(async ({ request }) => {
      const input = await body(request, RegisterRequestSchema)
      return json(AuthResponseSchema, await db.register(input), 201)
    }),
  ),

  http.post(
    api(apiPaths.login),
    withScenario(async ({ request }) => {
      const input = await body(request, LoginRequestSchema)
      return json(AuthResponseSchema, await db.login(input.email, input.password))
    }),
  ),

  http.get(
    api(apiPaths.session),
    withScenario(({ request }) => {
      const { user } = requireUser(request)
      const resolved = db.resolveToken(request.headers.get('Authorization')?.slice(7) ?? '')
      const expiresAt = resolved && resolved !== 'expired' ? resolved.expiresAt : Date.now()
      return json(SessionResponseSchema, {
        user: db.user(user.id),
        expiresAt: new Date(expiresAt).toISOString(),
      })
    }),
  ),

  http.post(
    api(apiPaths.logout),
    withScenario(({ request }) => {
      // Logout is idempotent: an expired/unknown token still "logs out".
      const token = /^Bearer\s+(.+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1]
      if (token) db.logout(token)
      return new HttpResponse(null, { status: 204 })
    }),
  ),
]
