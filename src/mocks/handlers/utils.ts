import { delay, HttpResponse, type DefaultBodyType, type PathParams } from 'msw'
import type { z } from 'zod'

import type { ApiError } from '@/shared/contracts'

import { db } from '../db'
import { MockHttpError } from '../db/errors'
import type { DbUser } from '../db/state'
import { scenarios } from '../scenarios'

const API_BASE = import.meta.env.VITE_API_URL ?? '/api'

/** MSW path for an API route, e.g. api('/nfts/:id'). */
export const api = (path: string) => `${API_BASE}${path}`

function apiPath(requestUrl: string): string {
  const base = new URL(API_BASE, window.location.origin).pathname.replace(/\/$/, '')
  const pathname = new URL(requestUrl).pathname
  return pathname.startsWith(base) ? pathname.slice(base.length) || '/' : pathname
}

interface ResolverInfo {
  request: Request
  params: PathParams
}
type Resolver = (info: ResolverInfo) => Response | Promise<Response>

export function errorResponse(status: number, body: ApiError) {
  return HttpResponse.json(body, { status })
}

/**
 * Wraps every handler: applies the active scenario (latency, timeout, offline, forced errors) and
 * converts `MockHttpError` thrown by db/handlers into the standard error envelope.
 */
export function withScenario(resolver: Resolver) {
  return async (info: ResolverInfo): Promise<Response> => {
    const method = info.request.method.toUpperCase()
    const path = apiPath(info.request.url)
    await delay(scenarios.latencyFor(method, path))
    if (scenarios.takeHang(method, path)) await delay('infinite')
    if (scenarios.current().offline) return HttpResponse.error()
    const rule = scenarios.matchError(method, path)
    if (rule) return errorResponse(rule.status, { code: rule.code, message: rule.message })
    try {
      return await resolver(info)
    } catch (error) {
      if (error instanceof MockHttpError) return errorResponse(error.status, error.body)
      console.error('[mock] unhandled error', error)
      return errorResponse(503, { code: 'UNAVAILABLE', message: 'Falha inesperada no mock.' })
    }
  }
}

/** Responds only with data that passes the response contract. */
export function json<T extends z.ZodType>(schema: T, data: z.input<T>, status = 200) {
  return HttpResponse.json(schema.parse(data) as DefaultBodyType, { status })
}

function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_'
    out[key] ??= issue.message
  }
  return out
}

/** Parses the JSON body with the same zod schema the client uses. */
export async function body<T extends z.ZodType>(request: Request, schema: T): Promise<z.output<T>> {
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    throw new MockHttpError(400, 'VALIDATION', 'Corpo da requisição inválido.')
  }
  const result = schema.safeParse(raw)
  if (!result.success) {
    throw new MockHttpError(422, 'VALIDATION', 'Verifique os campos destacados.', {
      fieldErrors: fieldErrors(result.error),
    })
  }
  return result.data
}

export function param(info: ResolverInfo, name: string): string {
  const value = info.params[name]
  if (typeof value !== 'string' || !value)
    throw new MockHttpError(400, 'VALIDATION', `Parâmetro ${name} ausente.`)
  return value
}

function bearer(request: Request): string | null {
  const header = request.headers.get('Authorization') ?? ''
  const match = /^Bearer\s+(.+)$/i.exec(header)
  return match?.[1] ?? null
}

/** Resolves the session user or throws 401 (UNAUTHENTICATED / SESSION_EXPIRED). */
export function requireUser(request: Request): { user: DbUser; token: string } {
  const token = bearer(request)
  if (!token) throw new MockHttpError(401, 'UNAUTHENTICATED', 'Faça login para continuar.')
  const resolved = db.resolveToken(token)
  if (resolved === 'expired') {
    throw new MockHttpError(401, 'SESSION_EXPIRED', 'Sua sessão expirou. Entre novamente.')
  }
  if (!resolved)
    throw new MockHttpError(401, 'UNAUTHENTICATED', 'Sessão inválida. Entre novamente.')
  return { user: resolved.user, token }
}

/** Like requireUser, but guests are allowed (null). An invalid token is still a 401. */
export function optionalUser(request: Request): DbUser | null {
  return bearer(request) ? requireUser(request).user : null
}
