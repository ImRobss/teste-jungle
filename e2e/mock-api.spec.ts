import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'

/**
 * Contract checks of the MSW REST layer, called through the service worker exactly like
 * the app's Axios requests. Feature E2E (phases 3–7) cover the same flows through the UI.
 */

interface ApiResult<T = Record<string, unknown>> {
  status: number
  body: T
}

async function api<T = Record<string, unknown>>(
  page: Page,
  method: string,
  path: string,
  init: { body?: unknown; token?: string; headers?: Record<string, string> } = {},
): Promise<ApiResult<T>> {
  return page.evaluate(
    async ({ method, path, init }) => {
      const res = await fetch(`/api${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
          ...init.headers,
        },
        ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
      })
      const text = await res.text()
      return { status: res.status, body: text ? (JSON.parse(text) as unknown) : null }
    },
    { method, path, init },
  ) as Promise<ApiResult<T>>
}

async function login(page: Page, email = 'ana@kurio.dev', password = 'Kurio2026!') {
  const res = await api<{ token: string; user: { id: string } }>(page, 'POST', '/auth/login', {
    body: { email, password },
  })
  expect(res.status).toBe(200)
  return res.body
}

const collector = {
  displayName: 'Ana Colecionadora',
  username: 'ana.kurio',
  profileName: 'ana.kurio',
  email: 'ana@kurio.dev',
  ensName: 'ana-kurio.eth',
  referralCode: 'KURIO-ANA',
}

test.describe('contrato da API mock (MSW)', () => {
  // A screen that makes no catalog request: scenarios that count requests (503 twice, timeout
  // once) are consumed only by the calls of the test.
  test.beforeEach(async ({ page, mock: _mock }) => {
    await page.goto('/rota-inexistente')
    await page.waitForFunction(() => window.__mock?.ready === true)
  })

  test('catálogo: paginação, filtros combinados, ordenação e 404 @desktop', async ({
    page,
    mock: _mock,
  }) => {
    const all = await api<{ total: number; items: unknown[]; pageSize: number }>(
      page,
      'GET',
      '/nfts',
    )
    expect(all.status).toBe(200)
    expect(all.body.total).toBeGreaterThanOrEqual(40)
    expect(all.body.items).toHaveLength(9)

    const page6 = await api<{ items: unknown[] }>(page, 'GET', '/nfts?page=6')
    expect(page6.body.items.length).toBeGreaterThan(0)

    const cheap = await api<{ items: { price: string }[] }>(page, 'GET', '/nfts?sort=price-asc')
    expect(cheap.body.items[0]?.price).toBe('0.02')

    const combo = await api<{
      items: { collection: string; network: string }[]
      facets: { collections: { value: string; count: number }[] }
    }>(page, 'GET', '/nfts?collections=musica,fotografia&networks=ethereum&pageSize=48')
    expect(combo.body.items.length).toBeGreaterThan(0)
    for (const item of combo.body.items) {
      expect(['musica', 'fotografia']).toContain(item.collection)
      expect(item.network).toBe('ethereum')
    }

    const missing = await api(page, 'GET', '/nfts/kurio-99999')
    expect(missing.status).toBe(404)
    expect(missing.body).toMatchObject({ code: 'NOT_FOUND' })

    const invalid = await api(page, 'GET', '/nfts?sort=bogus')
    expect(invalid.status).toBe(400)
  })

  test('auth: credenciais, sessão, expiração, conflito e senha com hash @desktop', async ({
    page,
    mock,
  }) => {
    const wrong = await api(page, 'POST', '/auth/login', {
      body: { email: 'ana@kurio.dev', password: 'errada123' },
    })
    expect(wrong.status).toBe(422)
    expect(wrong.body).toMatchObject({ code: 'INVALID_CREDENTIALS' })

    const { token, user } = await login(page)
    const session = await api(page, 'GET', '/auth/session', { token })
    expect(session.status).toBe(200)
    expect(session.body).toMatchObject({ user: { id: user.id, email: 'ana@kurio.dev' } })

    expect((await api(page, 'GET', '/auth/session')).body).toMatchObject({
      code: 'UNAUTHENTICATED',
    })

    await mock.expireSessions()
    const expired = await api(page, 'GET', '/auth/session', { token })
    expect(expired.status).toBe(401)
    expect(expired.body).toMatchObject({ code: 'SESSION_EXPIRED' })

    const conflict = await api(page, 'POST', '/auth/register', {
      body: { username: 'outra.ana', email: 'ana@kurio.dev', password: 'Senha1234' },
    })
    expect(conflict.status).toBe(409)
    expect(conflict.body).toMatchObject({
      code: 'EMAIL_TAKEN',
      fieldErrors: { email: expect.any(String) },
    })

    const invalid = await api(page, 'POST', '/auth/register', {
      body: { username: 'X', email: 'nope', password: '1' },
    })
    expect(invalid.status).toBe(422)
    expect(Object.keys((invalid.body as { fieldErrors: object }).fieldErrors)).toEqual(
      expect.arrayContaining(['username', 'email', 'password']),
    )

    // Never stored in clear text.
    const state = JSON.stringify(await mock.state())
    expect(state).not.toContain('Kurio2026!')
    expect(state).toContain('passwordHash')
  })

  test('carrinho, cupom, pedido idempotente, confirmação e isolamento @desktop', async ({
    page,
    mock: _mock,
  }) => {
    const ana = await login(page)
    const nft = await api<{ editions: { id: string; available: number }[] }>(
      page,
      'GET',
      '/nfts/kurio-042',
    )
    const edition = nft.body.editions.find((e) => e.available >= 2)
    expect(edition).toBeDefined()
    const line = { nftId: 'kurio-042', editionId: edition?.id ?? '', quantity: 2 }

    const added = await api<{ items: { quantity: number }[] }>(page, 'POST', '/cart/items', {
      token: ana.token,
      body: line,
    })
    expect(added.status).toBe(201)
    expect(added.body.items[0]?.quantity).toBe(2)

    const over = await api(
      page,
      'PATCH',
      `/cart/items/${(added.body.items[0] as unknown as { id: string }).id}`,
      {
        token: ana.token,
        body: { quantity: 999 },
      },
    )
    expect(over.status).toBe(409)
    expect(over.body).toMatchObject({ code: 'AVAILABILITY' })

    const invalidCoupon = await api(page, 'POST', '/quote', {
      body: { items: [line], couponCode: 'NAOEXISTE' },
    })
    expect(invalidCoupon.body).toMatchObject({ code: 'COUPON_INVALID' })
    const expiredCoupon = await api(page, 'POST', '/quote', {
      body: { items: [line], couponCode: 'LANCAMENTO5' },
    })
    expect(expiredCoupon.body).toMatchObject({ code: 'COUPON_EXPIRED' })

    const quote = await api<{
      quoteId: string
      subtotal: string
      discount: string
      networkFee: string
      total: string
    }>(page, 'POST', '/quote', { token: ana.token, body: { items: [line], couponCode: 'kurio10' } })
    expect(quote.status).toBe(200)
    expect(quote.body).toMatchObject({
      subtotal: '2.38',
      discount: '0.238',
      networkFee: '0.016',
      total: '2.158',
    })

    const order = {
      quoteId: quote.body.quoteId,
      walletId: 'w_ana_primary',
      network: 'ethereum',
      collector,
    }
    const headers = { 'Idempotency-Key': 'e2e-key-0001' }
    const first = await api<{ id: string; status: string }>(page, 'POST', '/orders', {
      token: ana.token,
      body: order,
      headers,
    })
    expect(first.status).toBe(201)
    expect(first.body.status).toBe('pending')

    const replay = await api<{ id: string }>(page, 'POST', '/orders', {
      token: ana.token,
      body: order,
      headers,
    })
    expect(replay.status).toBe(200)
    expect(replay.body.id).toBe(first.body.id)

    const reuse = await api(page, 'POST', '/orders', {
      token: ana.token,
      body: { ...order, collector: { ...collector, displayName: 'Outro Nome' } },
      headers,
    })
    expect(reuse.status).toBe(409)
    expect(reuse.body).toMatchObject({ code: 'IDEMPOTENCY' })

    const noKey = await api(page, 'POST', '/orders', { token: ana.token, body: order })
    expect(noKey.status).toBe(400)

    // Simulated payment settles → confirmed, with tx hash; purchased items leave the cart.
    await expect
      .poll(
        async () =>
          (
            await api<{ status: string }>(page, 'GET', `/orders/${first.body.id}`, {
              token: ana.token,
            })
          ).body.status,
        { timeout: 10_000 },
      )
      .toBe('confirmed')
    const receipt = await api<{ txHash: string; snapshot: { total: string } }>(
      page,
      'GET',
      `/orders/${first.body.id}`,
      { token: ana.token },
    )
    expect(receipt.body.txHash).toMatch(/^0x[0-9a-f]{64}$/)
    expect(receipt.body.snapshot.total).toBe('2.158')
    expect(
      (await api<{ items: unknown[] }>(page, 'GET', '/cart', { token: ana.token })).body.items,
    ).toHaveLength(0)

    // Another user cannot see Ana's order.
    const bruno = await login(page, 'bruno@kurio.dev')
    const leak = await api(page, 'GET', `/orders/${first.body.id}`, { token: bruno.token })
    expect(leak.status).toBe(404)
  })

  test('cenários: offline, 503 com recuperação e timeout após criar pedido @desktop', async ({
    page,
    mock,
  }) => {
    await mock.setScenario('catalog-error')
    expect((await api(page, 'GET', '/nfts')).status).toBe(503)
    expect((await api(page, 'GET', '/nfts')).status).toBe(503)
    expect((await api(page, 'GET', '/nfts')).status).toBe(200)

    await mock.setScenario('offline')
    const offline = await page.evaluate(() =>
      fetch('/api/nfts').then(
        () => 'ok',
        () => 'network-error',
      ),
    )
    expect(offline).toBe('network-error')

    await mock.setScenario('order-timeout')
    const ana = await login(page)
    const nft = await api<{ editions: { id: string; available: number }[] }>(
      page,
      'GET',
      '/nfts/kurio-009',
    )
    const edition = nft.body.editions.find((e) => e.available >= 1)
    const quote = await api<{ quoteId: string }>(page, 'POST', '/quote', {
      token: ana.token,
      body: { items: [{ nftId: 'kurio-009', editionId: edition?.id ?? '', quantity: 1 }] },
    })
    const order = {
      quoteId: quote.body.quoteId,
      walletId: 'w_ana_primary',
      network: 'ethereum',
      collector,
    }
    const headers = { 'Idempotency-Key': 'e2e-timeout-0001' }
    const lost = await page.evaluate(
      ({ order, headers, token }) =>
        fetch('/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            ...headers,
          },
          body: JSON.stringify(order),
          signal: AbortSignal.timeout(2000),
        }).then(
          () => 'ok',
          (error: unknown) => (error instanceof Error ? error.name : 'unknown'),
        ),
      { order, headers, token: ana.token },
    )
    expect(lost).toBe('TimeoutError')
    // Retry with the same key recovers the order created by the lost attempt.
    const retry = await api<{ id: string }>(page, 'POST', '/orders', {
      token: ana.token,
      body: order,
      headers,
    })
    expect(retry.status).toBe(200)
    expect(retry.body.id).toMatch(/^ord_/)
  })

  test('cenário request-timeout: a 1ª chamada não responde e a 2ª funciona @desktop', async ({
    page,
    mock,
  }) => {
    await mock.setScenario('request-timeout')
    for (const path of ['/nfts', '/nfts/kurio-042']) {
      const first = await page.evaluate(
        (p) =>
          fetch(`/api${p}`, { signal: AbortSignal.timeout(1500) }).then(
            () => 'ok',
            (error: unknown) => (error instanceof Error ? error.name : 'unknown'),
          ),
        path,
      )
      expect(first).toBe('TimeoutError')
      expect((await api(page, 'GET', path)).status).toBe(200)
    }
  })

  test('cenário session-expired pela URL expira uma vez e não repete no refresh @desktop', async ({
    page,
    mock: _mock,
  }) => {
    const ready = () => page.waitForFunction(() => window.__mock?.ready === true)
    const before = await login(page)

    await page.goto('/?scenario=session-expired')
    await ready()
    const expired = await api(page, 'GET', '/auth/session', { token: before.token })
    expect(expired.status).toBe(401)
    expect(expired.body).toMatchObject({ code: 'SESSION_EXPIRED' })

    const after = await login(page)
    await page.reload()
    await ready()
    expect((await api(page, 'GET', '/auth/session', { token: after.token })).status).toBe(200)
  })

  test('estoque: dois pedidos pendentes da mesma edição 1/1 não são ambos confirmados @desktop', async ({
    page,
    mock,
  }) => {
    await mock.setScenario('payment-pending')
    const ana = await login(page)
    const line = { nftId: 'kurio-009', editionId: 'kurio-009-1-1', quantity: 1 }

    const createOrder = async (key: string) => {
      const quote = await api<{ quoteId: string }>(page, 'POST', '/quote', {
        token: ana.token,
        body: { items: [line] },
      })
      const order = await api<{ id: string }>(page, 'POST', '/orders', {
        token: ana.token,
        body: {
          quoteId: quote.body.quoteId,
          walletId: 'w_ana_primary',
          network: 'ethereum',
          collector,
        },
        headers: { 'Idempotency-Key': key },
      })
      expect(order.status).toBe(201)
      return order.body.id
    }
    const firstId = await createOrder('e2e-stock-0001')
    const secondId = await createOrder('e2e-stock-0002')
    await mock.settleOrder(firstId, 'confirm')
    await mock.settleOrder(secondId, 'confirm')

    const read = async (id: string) =>
      (
        await api<{ status: string; txHash: string | null; rejectionReason: string | null }>(
          page,
          'GET',
          `/orders/${id}`,
          { token: ana.token },
        )
      ).body
    expect((await read(firstId)).status).toBe('confirmed')
    const second = await read(secondId)
    expect(second).toMatchObject({ status: 'rejected', txHash: null })
    expect(second.rejectionReason).toContain('esgotou')

    const nft = await api<{ editions: { id: string; available: number }[] }>(
      page,
      'GET',
      '/nfts/kurio-009',
    )
    expect(nft.body.editions.find((e) => e.id === line.editionId)?.available).toBe(0)
  })
})
