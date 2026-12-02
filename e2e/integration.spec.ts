import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'
import { addToCart, APE, confirmButton, connected, line, openReview, review } from './purchase'

/** Journeys that cross the catalog, the account and the purchase. */

async function openMenu(page: Page) {
  if ((page.viewportSize()?.width ?? 0) < 1024) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
  }
}

async function login(page: Page, email: string) {
  const form = page.getByRole('dialog')
  await form.getByLabel('E-mail').fill(email)
  await form.getByLabel('Senha', { exact: true }).fill('Kurio2026!')
  await form.getByRole('button', { name: 'Entrar', exact: true }).click()
}

async function logout(page: Page, withOpenPurchase = false) {
  await openMenu(page)
  await page.getByRole('link', { name: /^Minha conta/ }).click()
  await page
    .getByRole('navigation', { name: 'Minha conta' })
    .getByRole('button', { name: 'Sair' })
    .click()
  if (withOpenPurchase) {
    await page.getByRole('button', { name: 'Sair mesmo assim' }).click()
  }
  await expect(page.getByText('Você saiu da sua conta.')).toBeVisible()
}

test('[3][5][6][8] visitante → cadastro → carteira → compra → recibo', async ({ page, mock }) => {
  await addToCart(page, APE, '1/50', 2)
  // On phones the toast covers the header link while it lasts.
  await expect(page.getByText(/foi para o carrinho/)).toHaveCount(0, { timeout: 10_000 })
  await page.getByRole('link', { name: 'Carrinho, 2 itens' }).click()
  await page.getByRole('link', { name: 'Conectar e finalizar' }).click()
  await expect(page).toHaveURL(/\/login\?redirect=%2Fpagamento/)
  const form = page.getByRole('dialog')
  await form
    .getByRole('link', { name: /^(Criar|Crie uma) conta$/ })
    .first()
    .click()
  await form.getByLabel('Nome de usuário').fill('caio')
  await form.getByLabel('E-mail').fill('caio@kurio.dev')
  await form.getByLabel('Senha', { exact: true }).fill('Segredo123')
  await form.getByLabel('Confirmar senha', { exact: true }).fill('Segredo123')
  await form.getByRole('button', { name: /^Criar (conta|perfil)$/ }).click()

  // The new account inherited the visitor's cart, but has no wallet yet.
  await expect(page).toHaveURL('/pagamento')
  await expect(page.getByRole('link', { name: 'Carrinho, 2 itens' })).toBeVisible()
  await page.getByRole('link', { name: 'Cadastrar carteira' }).click()
  const wallet = page.getByRole('form', { name: 'Carteira principal' })
  await wallet.getByLabel('Nome de exibição').fill('Caio')
  await wallet.getByLabel('Apelido da carteira').fill('Cofre do Caio')
  await wallet.getByRole('combobox', { name: 'Rede' }).click()
  await page.getByRole('option', { name: 'Polygon' }).click()
  await wallet.getByLabel('Nome do perfil').fill('caio')
  await wallet.getByLabel('Endereço da carteira').fill(`0x${'ab'.repeat(20)}`)
  await wallet.getByRole('combobox', { name: 'Tipo de carteira' }).click()
  await page.getByRole('option', { name: 'WalletConnect' }).click()
  await wallet.getByLabel('Código de indicação').fill('KURIO')
  await wallet.getByLabel('E-mail').fill('caio@kurio.dev')
  await wallet.getByLabel('Nome ENS').fill('caio-nft')
  await wallet.getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(page.getByText('Carteira principal salva.')).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL('/pagamento')
  await expect(page.getByLabel('Nome de usuário')).toHaveValue('caio')
  await expect(page.getByRole('combobox', { name: 'Rede' })).toHaveText('Polygon')
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await expect(page.getByText(/^Conectada: 0xabab…abab na Polygon/)).toBeVisible()
  await openReview(page)
  // 2.38 + the Polygon fee
  await expect(review(page).getByTestId('quote-total')).toHaveText('2.382 ETH')
  await confirmButton(page).click()
  await expect(
    page.getByRole('heading', { name: 'Seus NFTs agora estão na sua carteira' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: /Ver no Polygonscan/ })).toBeVisible()
  await expect(page.getByTestId('order-total')).toHaveText('2.382 ETH')
  expect(JSON.stringify(await mock.state())).not.toContain('Segredo123')
})

test('[3][5][6] troca de usuário sem recarregar não leva carrinho, cupom, rascunho nem pedido', async ({
  page,
  mock,
}) => {
  await addToCart(page, APE, '1/50')
  // On phones the toast covers the header link while it lasts.
  await expect(page.getByText(/foi para o carrinho/)).toHaveCount(0, { timeout: 10_000 })
  await page.getByRole('link', { name: 'Carrinho, 1 item' }).click()
  await page.getByLabel('Código promocional').fill('KURIO10')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(page.getByText('Cupom KURIO10 aplicado.')).toBeVisible()
  await page.getByRole('link', { name: 'Conectar e finalizar' }).click()
  await login(page, 'ana@kurio.dev')
  await page.getByLabel('Observação do colecionador (opcional)').fill('segredo da Ana')
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await expect(page.getByText(/^Conectada:/)).toBeVisible()
  await mock.setScenario('payment-pending')
  await openReview(page)
  await confirmButton(page).click()
  await expect(page.getByRole('heading', { name: 'Pagamento em processamento' })).toBeVisible()
  const orderPath = new URL(page.url()).pathname
  await page.evaluate(() => document.documentElement.setAttribute('data-same-document', ''))

  await logout(page, true)
  const leftovers = await page.evaluate(() =>
    [localStorage, sessionStorage].flatMap((s) =>
      Object.keys(s).filter((k) => k.startsWith('kurio:user:')),
    ),
  )
  expect(leftovers).toEqual([])
  await expect(
    page.getByRole('banner').getByRole('link', { name: 'Carrinho' }),
  ).toHaveAccessibleName('Carrinho')

  await openMenu(page)
  await page.getByRole('link', { name: 'Entrar', exact: true }).click()
  await login(page, 'bruno@kurio.dev')
  await expect(page.getByText('Olá, Bruno Lima!')).toBeVisible()
  await connected(page)
  await page.getByRole('banner').getByRole('link', { name: 'Carrinho' }).click()
  await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
  // Ana's payment ends now: nothing of it reaches Bruno.
  await mock.settleOrder(orderPath.replace('/pedido/', ''), 'confirm')
  await mock.updateNft('kurio-314', { price: '3.33' })
  await expect(page.getByTestId('realtime-announcer')).toContainText('3.33 ETH')
  await expect(page.getByText('Seu pedido foi confirmado.')).toHaveCount(0)
  await expect(page.locator('html')).toHaveAttribute('data-same-document', '')

  await page.goto(orderPath)
  await expect(page.getByRole('heading', { name: 'Pedido não encontrado' })).toBeVisible()
  await expect(page.getByText('segredo da Ana')).toHaveCount(0)
})

test('[3][6] outra aba troca de conta com o pedido em envio: nada da anterior fica na tela', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50')
  await page.goto('/pagamento')
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await expect(page.getByText(/^Conectada:/)).toBeVisible()
  await openReview(page)
  await mock.setScenario('order-timeout')
  await confirmButton(page).click()
  await expect
    .poll(async () => ((await mock.state()) as { orders: unknown[] }).orders.length)
    .toBe(1)
  // Another tab logs in as Bruno while Ana's request is still open.
  const other = await page.context().newPage()
  await other.goto('/rota-inexistente')
  await other.waitForFunction(() => window.__mock?.ready === true)
  await other.evaluate(() => {
    const auth = window.__mock?.login('bruno@kurio.dev')
    if (auth) localStorage.setItem('kurio:session:token', auth.token)
  })
  await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
  await expect(page.getByText('Ana Colecionadora')).toHaveCount(0)
  await expect(page).toHaveURL('/pagamento')
})

test('[4][5][8] favoritos, perfil e carrinho da conta convivem após refresh', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, 'kurio-009', '1/50')
  await page.goto('/favoritos')
  await expect(page.getByRole('article', { name: 'Emerald Ape #042' })).toBeVisible()
  await page.goto('/perfil')
  await page.getByLabel('Nome de exibição').fill('Ana Nova')
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page.getByText('Perfil atualizado.')).toBeVisible()
  await page.reload()
  await page.getByRole('banner').getByRole('link', { name: 'Carrinho, 1 item' }).click()
  await expect(line(page, /Sage Nomad #009/)).toBeVisible()
  await openMenu(page)
  await expect(page.getByRole('link', { name: 'Minha conta, Ana Nova' })).toBeVisible()
})

test('[3][6] conta trocada durante a recotação: o pedido não sai com o token da outra', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50')
  await page.goto('/pagamento')
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await expect(page.getByText(/^Conectada:/)).toBeVisible()
  await openReview(page)
  const posts: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/api/orders')) posts.push(r.url())
  })
  const other = await page.context().newPage()
  await other.goto('/rota-inexistente')
  await other.waitForFunction(() => window.__mock?.ready === true)

  // The requote takes 2.5 s; the account changes inside it.
  await mock.setScenario('slow')
  const requote = page.waitForRequest((r) => r.url().endsWith('/api/quote'))
  await confirmButton(page).click()
  await requote
  await other.evaluate(() => {
    const auth = window.__mock?.login('bruno@kurio.dev')
    if (auth) localStorage.setItem('kurio:session:token', auth.token)
  })
  await expect(page.getByText('Seu carrinho está vazio')).toBeVisible({ timeout: 15_000 })
  expect(posts).toEqual([])
  expect(
    await page.evaluate(() => localStorage.getItem('kurio:user:u_ana:order-attempt')),
  ).toBeNull()
})

test('[10] pedido confirmado antes da resposta do envio: o reenvio mostra o estado atual', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50')
  await page.goto('/pagamento')
  await connected(page)
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await expect(page.getByText(/^Conectada:/)).toBeVisible()
  await openReview(page)
  await mock.setScenario('order-timeout')
  await confirmButton(page).click()
  // The event arrives while the answer never does.
  await expect(page.getByText('Seu pedido foi confirmado.')).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Verificar pedido' }).click()
  await expect(
    page.getByRole('heading', { name: 'Seus NFTs agora estão na sua carteira' }),
  ).toBeVisible()
  // The attempt is over: the payment page is free again.
  await page.goto('/pagamento')
  await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
})

test('[7][11] sair com envio sem resposta pede confirmação e leva de volta à compra', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50')
  await page.goto('/pagamento')
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await expect(page.getByText(/^Conectada:/)).toBeVisible()
  await openReview(page)
  await mock.setScenario('order-timeout')
  await confirmButton(page).click()
  await expect
    .poll(async () => ((await mock.state()) as { orders: unknown[] }).orders.length)
    .toBe(1)

  await page.goto('/perfil')
  const exit = page
    .getByRole('navigation', { name: 'Minha conta' })
    .getByRole('button', { name: 'Sair' })
  const warning = page.getByRole('dialog', { name: 'Sair com uma compra em aberto?' })
  await exit.click()
  await expect(warning).toContainText('o pedido pode já ter sido criado')
  await page.keyboard.press('Escape')
  await expect(warning).toBeHidden()
  await expect(exit).toBeFocused()

  // The shortcut works from the drawer too.
  if ((page.viewportSize()?.width ?? 0) < 1024) {
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Sair' }).click()
  } else {
    await exit.click()
  }
  await warning.getByRole('link', { name: 'Ver a compra' }).click()
  await page.getByRole('button', { name: 'Verificar pedido' }).click()
  await expect(
    page.getByRole('heading', { name: 'Seus NFTs agora estão na sua carteira' }),
  ).toBeVisible()
  expect(((await mock.state()) as { orders: unknown[] }).orders).toHaveLength(1)

  // Nothing open any more: logs out at once.
  await page.goto('/perfil')
  await exit.click()
  await expect(page.getByText('Você saiu da sua conta.')).toBeVisible()
})

test('[5] merge que falha é reenviado com a mesma chave de idempotência', async ({
  page,
  mock,
}) => {
  await addToCart(page, APE, '1/50', 2)
  const keys: string[] = []
  page.on('request', (r) => {
    if (r.url().endsWith('/api/cart/merge')) keys.push(r.headers()['idempotency-key'] ?? '')
  })
  await page.evaluate(() => {
    const auth = window.__mock?.login('bruno@kurio.dev')
    if (auth) localStorage.setItem('kurio:session:token', auth.token)
  })
  await page.goto('/carrinho')
  await expect(line(page, /Emerald Ape/)).toBeVisible()
  expect(keys).toHaveLength(1)

  // New items, API down: every resend, even after a refresh, carries the key of this content.
  keys.length = 0
  await page.evaluate(() => localStorage.removeItem('kurio:session:token'))
  await addToCart(page, APE, '1/50')
  await page.evaluate(() => {
    const auth = window.__mock?.login('bruno@kurio.dev')
    if (auth) localStorage.setItem('kurio:session:token', auth.token)
  })
  await mock.setScenario('cart-merge-error')
  await page.goto('/carrinho')
  await expect(page.getByText('Não foi possível carregar o carrinho')).toBeVisible()
  await mock.setScenario('default')
  await page.reload()
  await expect(line(page, /Emerald Ape/).getByTestId('quantity')).toHaveText('3')
  expect(keys.length).toBeGreaterThan(1)
  expect(new Set(keys).size).toBe(1)
  expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/)
})

test('[3][5] conta trocada com quantidades na fila: o resto da fila não é enviado', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50')
  await page.goto('/carrinho')
  const more = line(page, /Emerald Ape/).getByRole('button', { name: 'Aumentar quantidade' })
  await expect(more).toBeVisible()
  const other = await page.context().newPage()
  await other.goto('/rota-inexistente')
  await other.waitForFunction(() => window.__mock?.ready === true)

  const patches: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'PATCH') patches.push(r.url())
  })
  await mock.setScenario('slow')
  for (let i = 0; i < 3; i++) await more.click()
  await expect(line(page, /Emerald Ape/).getByTestId('quantity')).toHaveText('4')
  await other.evaluate(() => {
    const auth = window.__mock?.login('bruno@kurio.dev')
    if (auth) localStorage.setItem('kurio:session:token', auth.token)
  })
  // Bruno's cart takes longer than the request that was already on its way.
  await expect(page.getByText('Seu carrinho está vazio')).toBeVisible({ timeout: 15_000 })
  expect(patches).toHaveLength(1)
})
