import type { Page } from '@playwright/test'

import { expect, type MockFixture } from './fixtures'

export const APE = 'kurio-042'

export const line = (page: Page, name: string | RegExp) =>
  page.getByRole('list', { name: 'Itens do carrinho' }).getByRole('listitem', { name })
export const total = (page: Page) => page.getByTestId('quote-total').first()
/** The dialog is a second place with totals: the review always reads its own. */
export const review = (page: Page) => page.getByRole('dialog', { name: 'Revisar compra' })

export async function connected(page: Page) {
  await expect(page.getByTestId('realtime-status')).toHaveAttribute('data-status', 'connected', {
    timeout: 10_000,
  })
}

/** Adds through the detail page. `edition` is the visible label (e.g. "1/50"). */
export async function addToCart(page: Page, nftId: string, edition: string, quantity = 1) {
  await page.goto(`/nft/${nftId}`)
  await page.getByText(edition, { exact: true }).click()
  for (let i = 1; i < quantity; i++) {
    await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
  }
  await page.getByRole('button', { name: 'Adicionar ao carrinho' }).click()
  await expect(page.getByText(`(${edition}) foi para o carrinho.`)).toBeVisible()
}

/** Ana, with one Emerald Ape 1/50 in the cart, on the payment page. */
export async function openCheckout(page: Page, mock: MockFixture, quantity = 1) {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50', quantity)
  await page.goto('/pagamento')
  await expect(page.getByLabel('Nome de exibição')).toHaveValue('Ana Colecionadora')
  await connected(page)
}

export async function connectWallet(page: Page) {
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await expect(page.getByText(/^Conectada: 0x7A42…19E8 na /)).toBeVisible()
}

export async function openReview(page: Page) {
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await expect(review(page)).toBeVisible()
}

export const confirmButton = (page: Page) =>
  review(page).getByRole('button', { name: 'Confirmar compra' })

interface DbView {
  orders: { order: { id: string; status: string } }[]
}
export async function orders(mock: MockFixture) {
  return ((await mock.state()) as DbView).orders.map((o) => o.order)
}
