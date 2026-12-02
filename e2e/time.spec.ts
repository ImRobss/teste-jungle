import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'
import {
  addToCart,
  APE,
  confirmButton,
  connectWallet,
  openCheckout,
  openReview,
  orders,
  total,
} from './purchase'

/** Expirations driven by the browser clock (the mock server lives in the same clock). */
const advance = async (page: Page, minutes: number) => {
  const now = await page.evaluate(() => Date.now())
  await page.clock.setSystemTime(now + minutes * 60_000)
}

test('[3] sessão vence pelo relógio (2 h) e volta à rota depois do login', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/favoritos')
  await expect(page.getByRole('article', { name: 'Emerald Ape #042' })).toBeVisible()
  await advance(page, 119)
  await page.reload()
  await expect(page.getByRole('article', { name: 'Emerald Ape #042' })).toBeVisible()
  await advance(page, 2)
  await page.reload()
  await expect(page).toHaveURL(/\/login\?redirect=%2Ffavoritos/)
  await page.getByRole('dialog').getByLabel('E-mail').fill('ana@kurio.dev')
  await page.getByRole('dialog').getByLabel('Senha', { exact: true }).fill('Kurio2026!')
  await page.getByRole('dialog').getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL('/favoritos')
  await expect(page.getByRole('article', { name: 'Emerald Ape #042' })).toBeVisible()
})

test('[9] cotação vencida (5 min) na revisão é renovada antes do envio', async ({ page, mock }) => {
  await openCheckout(page, mock)
  await connectWallet(page)
  await openReview(page)
  await advance(page, 6)
  await confirmButton(page).click()
  await expect(
    page.getByRole('heading', { name: 'Seus NFTs agora estão na sua carteira' }),
  ).toBeVisible()
  expect(await orders(mock)).toHaveLength(1)
})

test('[5] cupom que vence depois de aplicado sai com aviso e o total é refeito', async ({
  page,
  mock: _mock,
}) => {
  await addToCart(page, APE, '1/50', 2)
  await page.goto('/carrinho')
  await page.getByLabel('Código promocional').fill('KURIO10')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(total(page)).toHaveText('2.158 ETH')
  await page.clock.setSystemTime(new Date('2100-01-01T12:00:00Z'))
  await page.reload()
  await expect(page.getByText('O cupom foi removido.')).toBeVisible()
  await expect(total(page)).toHaveText('2.396 ETH')
  await expect(page.getByLabel('Código promocional')).toBeVisible()
})
