import type { Page } from '@playwright/test'

import { expect, test, type MockFixture } from './fixtures'

const ID = 'kurio-042'
const title = (page: Page, name = 'Emerald Ape #042') =>
  page.getByRole('heading', { level: 1, name })
const buy = (page: Page) => page.getByRole('button', { name: /^(Comprar|Esgotado) / })

async function open(page: Page, mock: MockFixture, id = ID) {
  await page.goto(`/nft/${id}`)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByTestId('realtime-status')).toHaveAttribute('data-status', 'connected')
  const nft = await mock.getNft(id)
  if (!nft) throw new Error(`no fixture ${id}`)
  return nft
}

test('[2] acesso direto, refresh, galeria e zoom', async ({ page, mock }) => {
  await open(page, mock)
  await expect(title(page)).toBeVisible()
  await page.reload()
  await expect(title(page)).toBeVisible()

  const second = page.getByRole('button', { name: 'Imagem 2 de 2' })
  await second.click()
  await expect(second).toHaveAttribute('aria-current', 'true')
  await expect(page.getByRole('img', { name: 'Emerald Ape #042: detalhe da arte' })).toBeVisible()
})

test('[11] zoom da galeria prende o foco e o devolve @desktop', async ({ page, mock }) => {
  await open(page, mock)
  const trigger = page.getByRole('button', { name: 'Ampliar imagem' })
  await trigger.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Emerald Ape #042' })
  await expect(dialog).toBeVisible()
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab')
  expect(await dialog.evaluate((el) => el.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('[2] NFT inexistente mostra 404 com volta ao catálogo', async ({ page, mock: _mock }) => {
  await page.goto('/nft/nao-existe')
  await expect(title(page, 'NFT não encontrado')).toBeVisible()
  await page.getByRole('link', { name: 'Explorar o catálogo' }).click()
  await expect(page.getByTestId('nft-grid')).toBeVisible()
})

test('[2] edição esgotada não pode ser escolhida e a quantidade respeita o limite', async ({
  page,
  mock,
}) => {
  const nft = await open(page, mock)
  const ten = nft.editions.find((e) => e.label === '1/10')
  if (!ten) throw new Error('fixture without 1/10')
  await mock.updateNft(ID, { editions: [{ id: ten.id, available: 2 }] })

  await expect(page.getByRole('radio', { name: '1/1 (esgotada)' })).toBeDisabled()
  await expect(page.getByTestId('stock')).toHaveText('2 disponíveis nesta edição.')
  const more = page.getByRole('button', { name: 'Aumentar quantidade' })
  await more.click()
  await expect(page.getByTestId('quantity')).toHaveText('2')
  await expect(page.getByTestId('stock')).toHaveText(/Limite desta edição: 2 unidades/)
  await expect(more).toHaveAttribute('aria-disabled', 'true')
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('quantity')).toHaveText('2')

  // Open edition: stock is large, the per-order limit (10) wins.
  await page.getByText('ABERTA', { exact: true }).click()
  for (let i = 0; i < 8; i++) await more.click()
  await expect(page.getByTestId('quantity')).toHaveText('10')
  await expect(more).toHaveAttribute('aria-disabled', 'true')
})

test('[2] NFT totalmente esgotado bloqueia a compra', async ({ page, mock }) => {
  const state = await mock.getNft('kurio-077')
  expect(state?.available).toBe(0)
  await open(page, mock, 'kurio-077')
  await expect(page.getByTestId('stock')).toContainText('esgotado em todas as edições')
  await expect(buy(page)).toBeDisabled()
})

test('[9] preço e estoque mudam pelo socket; a edição escolhida esgota com aviso', async ({
  page,
  mock,
}) => {
  const nft = await open(page, mock)
  const ten = nft.editions.find((e) => e.label === '1/10')
  if (!ten) throw new Error('fixture without 1/10')
  const price = page.getByText('1.55 ETH').filter({ visible: true })
  await mock.updateNft(ID, { price: '1.55' })
  await expect(price.first()).toBeVisible()

  await page.getByRole('radio', { name: '1/10' }).focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('radio', { name: '1/10' })).toBeChecked()
  await mock.updateNft(ID, { editions: [{ id: ten.id, available: 0 }] })
  await expect(page.getByTestId('stock')).toContainText('A edição 1/10 esgotou')
  await expect(buy(page)).toBeDisabled()

  await page.getByText('1/50', { exact: true }).click()
  await expect(buy(page)).toBeEnabled()
})

test('[5] visitante adiciona ao carrinho do dispositivo até o limite', async ({ page, mock }) => {
  const nft = await open(page, mock)
  const ten = nft.editions.find((e) => e.label === '1/10')
  if (!ten) throw new Error('fixture without 1/10')
  await mock.updateNft(ID, { editions: [{ id: ten.id, available: 1 }] })
  await expect(page.getByTestId('stock')).toContainText('Limite desta edição: 1 unidade')
  const add = page.getByRole('button', { name: 'Adicionar ao carrinho' })
  await add.click()
  await expect(page.getByText('Emerald Ape #042 (1/10) foi para o carrinho.')).toBeVisible()
  await add.click()
  await expect(page.getByText('Não foi possível adicionar ao carrinho.')).toBeVisible()
})

test('[5] usuário logado compra: item vai para o carrinho da API', async ({ page, mock }) => {
  await mock.loginAs('bruno@kurio.dev')
  await open(page, mock)
  await buy(page).click()
  await expect(page).toHaveURL(/\/carrinho$/)
  const state = (await mock.state()) as {
    carts: Partial<Record<string, { lines: { nftId: string; quantity: number }[] }>>
  }
  expect(state.carts.u_bruno?.lines).toMatchObject([{ nftId: ID, quantity: 1 }])
})

test('[12] detalhe: skeleton no carregamento lento', async ({ page, mock: _mock }) => {
  await page.goto('/nft/kurio-042?scenario=slow')
  const skeleton = page.getByTestId('detail-skeleton')
  await expect(skeleton).toBeVisible()
  await expect(skeleton).toHaveAttribute('aria-busy', 'true')
  await expect(title(page)).toBeVisible({ timeout: 10_000 })
})

test('[12] detalhe: falha com nova tentativa', async ({ page, mock }) => {
  await page.goto('/nft/kurio-042?scenario=server-error')
  await expect(page.getByRole('alert')).toContainText('Não foi possível carregar este NFT')
  await mock.setScenario('default')
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(title(page)).toBeVisible()
})
