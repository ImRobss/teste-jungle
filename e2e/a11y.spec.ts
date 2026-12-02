import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'
import { addToCart, APE, confirmButton, connectWallet, openReview, total } from './purchase'

/** WCAG 2.2 A/AA + best practices on every screen of the challenge, with no exception. */
async function expectAccessible(page: Page) {
  // Toasts fade in and out: their half-transparent text is not a state to measure.
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 10_000 })
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()
  expect(
    violations.map((v) => ({
      id: v.id,
      help: v.help,
      nodes: v.nodes.map((n) => `${n.target.join(' ')} :: ${n.failureSummary ?? ''}`),
    })),
  ).toEqual([])
}

test.use({ contextOptions: { reducedMotion: 'reduce' } })

test('[11] axe: início', async ({ page, mock: _mock }) => {
  await expect(page.getByTestId('nft-grid').getByRole('article').first()).toBeVisible()
  await expectAccessible(page)
})

test('[11] axe: início sem resultados e com erro', async ({ page, mock }) => {
  await mock.setScenario('empty')
  await page.goto('/?q=nada')
  await expect(page.getByText('Nenhum NFT encontrado')).toBeVisible()
  await expectAccessible(page)
  await mock.setScenario('server-error')
  await page.goto('/?q=outra')
  await expect(page.getByRole('button', { name: 'Tentar novamente' }).first()).toBeVisible()
  await expectAccessible(page)
})

test('[11] axe: detalhe, esgotado e inexistente', async ({ page, mock: _mock }) => {
  await page.goto(`/nft/${APE}`)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Emerald Ape #042')
  await expect(page.getByRole('heading', { name: 'Mais desta coleção' })).toBeVisible()
  await expectAccessible(page)
  await page.goto('/nft/kurio-077')
  await expect(page.getByText('NFT esgotado em todas as edições.')).toBeVisible()
  await expectAccessible(page)
  await page.goto('/nft/nao-existe')
  await expect(page.getByRole('heading', { name: 'NFT não encontrado' })).toBeVisible()
  await expectAccessible(page)
})

test('[11] axe: carrinho vazio, com itens, com aviso e com erro de cupom', async ({
  page,
  mock,
}) => {
  await page.goto('/carrinho')
  await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
  await expectAccessible(page)
  await addToCart(page, APE, '1/50', 2)
  await page.goto('/carrinho')
  await expect(total(page)).toHaveText('2.396 ETH')
  await expectAccessible(page)
  await page.getByLabel('Código promocional').fill('NADA')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(page.getByText('Cupom inválido')).toBeVisible()
  await expectAccessible(page)
  await mock.updateNft(APE, { price: '1.50' })
  await page.reload()
  await expect(page.getByText('Os valores mudaram e o resumo foi atualizado')).toBeVisible()
  await expectAccessible(page)
})

test('[11] axe: pagamento, revisão e recibo', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50')
  await page.goto('/pagamento')
  await expect(total(page)).toHaveText('1.206 ETH')
  await page.getByLabel('Nome de exibição').fill('')
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await expect(page.getByText('Informe o nome de exibição')).toBeVisible()
  await expectAccessible(page)
  await page.getByLabel('Nome de exibição').fill('Ana')
  await connectWallet(page)
  await openReview(page)
  await expectAccessible(page)
  await mock.setScenario('payment-pending')
  await confirmButton(page).click()
  await expect(page.getByRole('heading', { name: 'Pagamento em processamento' })).toBeVisible()
  await expectAccessible(page)
  const { orders } = (await mock.state()) as { orders: { order: { id: string } }[] }
  await mock.settleOrder(orders[0]?.order.id ?? '', 'confirm')
  await expect(
    page.getByRole('heading', { name: 'Seus NFTs agora estão na sua carteira' }),
  ).toBeVisible()
  await expectAccessible(page)
})

for (const path of ['/login', '/cadastro']) {
  test(`[11] axe: ${path} com erros`, async ({ page, mock: _mock }) => {
    await page.goto(path)
    await page.getByRole('dialog').locator('button[type=submit]').click()
    await expect(page.getByText('E-mail inválido')).toBeVisible()
    await expectAccessible(page)
  })
}

for (const path of ['/perfil', '/carteiras', '/favoritos', '/rota-inexistente']) {
  test(`[11] axe: ${path}`, async ({ page, mock }) => {
    await mock.loginAs('ana@kurio.dev')
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeAttached()
    await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0)
    await expectAccessible(page)
  })
}

test('[11] axe: menu e filtros no celular @mobile', async ({ page, mock: _mock }) => {
  await page.getByRole('button', { name: 'Abrir menu' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectAccessible(page)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /filtros/i }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectAccessible(page)
})
