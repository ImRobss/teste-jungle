import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'
import {
  addToCart,
  APE,
  confirmButton,
  connected,
  connectWallet,
  line,
  openCheckout,
  openReview,
  orders,
  review,
  total,
} from './purchase'

const CONFIRMED = 'Seus NFTs agora estão na sua carteira'
const PENDING = 'Pagamento em processamento'
const REJECTED = 'Pagamento recusado'

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })

async function buy(page: Page) {
  await connectWallet(page)
  await openReview(page)
  await confirmButton(page).click()
}

test('[6] compra completa, do catálogo ao recibo confirmado', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await page
    .getByTestId('nft-grid')
    .getByRole('article', { name: 'Emerald Ape #042' })
    .getByRole('link')
    .click()
  await page.getByText('1/50', { exact: true }).click()
  await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
  await page.getByRole('button', { name: 'Comprar Emerald Ape #042' }).click()
  await expect(page).toHaveURL('/carrinho')
  await page.getByLabel('Código promocional').fill('KURIO10')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(total(page)).toHaveText('2.158 ETH')
  await page.getByRole('link', { name: 'Conectar e finalizar' }).click()

  await connectWallet(page)
  await openReview(page)
  await expect(review(page)).toContainText('Cofre da Ana · 0x7A42…19E8')
  await expect(review(page).getByTestId('quote-total')).toHaveText('2.158 ETH')
  await confirmButton(page).click()

  await expect(page).toHaveURL(/\/pedido\/ord/)
  await expect(heading(page, PENDING)).toBeVisible()
  await expect(page.getByText('ID da transação')).toBeHidden()
  await expect(heading(page, CONFIRMED)).toBeVisible()
  await expect(page.getByTestId('order-total')).toHaveText('2.158 ETH')
  await expect(page.getByText(/^0x[0-9a-f]{4}…[0-9a-f]{4}$/)).toBeVisible()
  await expect(page.getByRole('list', { name: 'Detalhes da transação' })).toContainText('(x 2)')
  await expect(page.getByRole('link', { name: /Ver no Etherscan/ })).toHaveAttribute(
    'href',
    /^https:\/\/etherscan\.io\/tx\/0x/,
  )

  // The receipt is the snapshot: the catalog moving on does not touch it.
  await mock.updateNft(APE, { price: '9.99' })
  await page.reload()
  await expect(heading(page, CONFIRMED)).toBeVisible()
  await expect(page.getByTestId('order-total')).toHaveText('2.158 ETH')
  await page.goto('/carrinho')
  await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
  expect(await orders(mock)).toHaveLength(1)
})

test('[6] só as unidades compradas saem do carrinho', async ({ page, mock }) => {
  await openCheckout(page, mock, 2)
  await mock.setScenario('payment-pending')
  await buy(page)
  await expect(heading(page, PENDING)).toBeVisible()

  // Added while the order is pending: not part of the purchase.
  await addToCart(page, APE, '1/50')
  await addToCart(page, 'kurio-314', '1/50')
  const [order] = await orders(mock)
  await connected(page)
  await mock.settleOrder(order.id, 'confirm')
  await expect(page.getByText('Seu pedido foi confirmado.')).toBeVisible()
  await page.getByRole('link', { name: 'Carrinho, 2 itens' }).click()
  await expect(line(page, /Emerald Ape/).getByTestId('quantity')).toHaveText('1')
  await expect(line(page, /Violet Nomad/).getByTestId('quantity')).toHaveText('1')
})

test('[6] conta sem carteira é levada ao cadastro', async ({ page, mock }) => {
  await mock.loginAs('bruno@kurio.dev')
  await addToCart(page, APE, '1/50')
  await page.goto('/pagamento')
  await expect(page.getByText('Você ainda não tem uma carteira')).toBeVisible()
  await page.getByRole('link', { name: 'Cadastrar carteira' }).click()
  await expect(page).toHaveURL('/carteiras')
})

test('[6] carteira: conexão obrigatória, recusa, provedor errado, troca de rede e desconexão', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock)
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await expect(page.getByText('Conecte a carteira para revisar a compra.')).toBeVisible()
  await expect(review(page)).toBeHidden()

  await page.getByText('Coinbase Wallet', { exact: true }).click()
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await expect(page.getByText('Esta carteira está cadastrada como MetaMask.')).toBeVisible()
  await page.getByText('MetaMask', { exact: true }).click()

  await mock.setScenario('wallet-rejected')
  await page.getByRole('button', { name: 'Conectar carteira' }).click()
  await expect(page.getByText('A conexão foi recusada na carteira.')).toBeVisible()
  await expect(page.getByText('Nenhuma carteira conectada')).toBeVisible()
  await connectWallet(page)
  await mock.setScenario('default')
  await page.reload()
  await expect(page.getByText(/^Conectada: 0x7A42…19E8 na Ethereum/)).toBeVisible()

  // Another network = another fee and another connection.
  await expect(total(page)).toHaveText('1.206 ETH')
  await page.getByRole('combobox', { name: 'Rede' }).click()
  await page.getByRole('option', { name: 'Polygon' }).click()
  await expect(total(page)).toHaveText('1.192 ETH')
  await expect(page.getByText('Nenhuma carteira conectada')).toBeVisible()
  await connectWallet(page)
  await page.getByRole('button', { name: 'Desconectar' }).click()
  await expect(page.getByText('Carteira desconectada.')).toBeVisible()
  await page.getByRole('button', { name: 'Revisar compra' }).click()
  await expect(review(page)).toBeHidden()
})

test('[11] formulário do pagamento valida, foca o erro e a revisão prende o foco', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock)
  await connectWallet(page)
  await page.getByLabel('Nome de exibição').fill('')
  await page.getByRole('main').getByLabel('E-mail').fill('errado')
  const submit = page.getByRole('button', { name: 'Revisar compra' })
  await submit.click()
  await expect(page.getByLabel('Nome de exibição')).toBeFocused()
  await expect(page.getByLabel('Nome de exibição')).toHaveAccessibleDescription(
    'Informe o nome de exibição',
  )
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveAccessibleDescription(
    'E-mail inválido',
  )

  await page.getByLabel('Nome de exibição').fill('Ana K')
  await page.getByRole('main').getByLabel('E-mail').fill('ana@kurio.dev')
  await submit.press('Enter')
  await expect(review(page)).toContainText('Ana K (ana.kurio)')
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab')
    expect(await review(page).evaluate((el) => el.contains(document.activeElement))).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(review(page)).toBeHidden()
  await expect(submit).toBeFocused()
  expect(await orders(mock)).toHaveLength(0)
})

test('[3] sessão expira no checkout: volta ao pagamento com o que foi digitado', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock)
  await connectWallet(page)
  await page.getByLabel('Observação do colecionador (opcional)').fill('Para a coleção')
  await openReview(page)
  await mock.expireSessions()
  await confirmButton(page).click()
  await expect(page).toHaveURL(/\/login\?redirect=%2Fpagamento/)
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('E-mail').fill('ana@kurio.dev')
  await dialog.getByLabel('Senha', { exact: true }).fill('Kurio2026!')
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL('/pagamento')
  await expect(page.getByLabel('Observação do colecionador (opcional)')).toHaveValue(
    'Para a coleção',
  )
  expect(await orders(mock)).toHaveLength(0)
  await openReview(page)
  await confirmButton(page).click()
  await expect(heading(page, CONFIRMED)).toBeVisible()
})

test('[7] pagamento recusado preserva o carrinho e permite tentar de novo', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock)
  await mock.setScenario('payment-rejected')
  await buy(page)
  await expect(heading(page, REJECTED)).toBeVisible()
  await expect(page.getByText(/Pagamento recusado pela carteira/)).toBeVisible()
  await expect(page.getByText('ID da transação')).toBeHidden()
  await expect(page.getByRole('link', { name: 'Carrinho, 1 item' })).toBeVisible()

  await mock.setScenario('default')
  await page.getByRole('link', { name: 'Tentar de novo' }).click()
  await openReview(page)
  await confirmButton(page).click()
  await expect(heading(page, CONFIRMED)).toBeVisible()
  // A new attempt is a new order; the rejected one stays rejected.
  expect((await orders(mock)).map((o) => o.status)).toEqual(['rejected', 'confirmed'])
})

test('[7] clique repetido cria um único pedido', async ({ page, mock }) => {
  await openCheckout(page, mock)
  await connectWallet(page)
  await openReview(page)
  const posts: string[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/api/orders')) posts.push(r.url())
  })
  await mock.setScenario('slow')
  await confirmButton(page).evaluate((el: HTMLButtonElement) => {
    el.click()
    el.click()
    el.click()
  })
  await expect(review(page).getByRole('button', { name: 'Enviando…' })).toBeDisabled()
  await expect(page).toHaveURL(/\/pedido\//, { timeout: 15_000 })
  // Counting orders is not enough: the API also refuses a second one.
  expect(posts).toHaveLength(1)
  expect(await orders(mock)).toHaveLength(1)
})

test('[7] timeout após criar o pedido: o reenvio recupera o mesmo pedido', async ({
  page,
  mock,
}) => {
  test.slow()
  await openCheckout(page, mock)
  await connectWallet(page)
  await openReview(page)
  await mock.setScenario('order-timeout')
  await confirmButton(page).click()
  await expect.poll(async () => (await orders(mock)).length).toBe(1)
  // The client's own timeout (15 s).
  await expect(page.getByText('A requisição demorou demais. Tente novamente.')).toBeVisible({
    timeout: 25_000,
  })
  await expect(page.getByRole('button', { name: 'Revisar compra' })).toBeHidden()
  await page.getByRole('button', { name: 'Verificar pedido' }).click()
  const [order] = await orders(mock)
  await expect(page).toHaveURL(`/pedido/${order.id}`)
  await expect(heading(page, CONFIRMED)).toBeVisible()
  expect(await orders(mock)).toHaveLength(1)
})

test('[7] refresh durante o envio: a mesma chave recupera o pedido', async ({ page, mock }) => {
  await openCheckout(page, mock)
  await connectWallet(page)
  await openReview(page)
  await mock.setScenario('order-timeout')
  await confirmButton(page).click()
  await expect.poll(async () => (await orders(mock)).length).toBe(1)
  await page.reload()
  await expect(page.getByText('Seu envio não teve resposta')).toBeVisible()
  await page.getByRole('button', { name: 'Verificar pedido' }).click()
  await expect(heading(page, CONFIRMED)).toBeVisible()
  expect(await orders(mock)).toHaveLength(1)
})

test('[7] falha de rede na recotação não envia nada e preserva o carrinho', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock)
  await connectWallet(page)
  await openReview(page)
  await mock.setScenario('offline')
  await confirmButton(page).click()
  // Refused before sending: the requote itself failed, so there is no attempt to recover.
  await expect(review(page).getByRole('alert').first()).toContainText('Sem conexão com o servidor')
  expect(await orders(mock)).toHaveLength(0)
  await mock.setScenario('default')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Carrinho, 1 item' })).toBeVisible()
  await openReview(page)
  await confirmButton(page).click()
  await expect(heading(page, CONFIRMED)).toBeVisible()
  expect(await orders(mock)).toHaveLength(1)
})

test('[9] preço muda na revisão: mostra o diff e exige nova confirmação', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock, 2)
  await connectWallet(page)
  await openReview(page)
  await mock.updateNft(APE, { price: '1.50' })
  await expect(review(page)).toContainText('A cotação mudou. Aceite os novos valores')
  await expect(review(page)).toContainText(
    /Preço de Emerald Ape #042 \(1\/50\).*1\.19 ETH.*1\.50 ETH/,
  )
  await expect(confirmButton(page)).toBeHidden()
  await review(page).getByRole('button', { name: 'Aceitar novos valores' }).click()
  await expect(review(page).getByTestId('quote-total')).toHaveText('3.016 ETH')
  expect(await orders(mock)).toHaveLength(0)
  await confirmButton(page).click()
  await expect(heading(page, CONFIRMED)).toBeVisible()
  await expect(page.getByTestId('order-total')).toHaveText('3.016 ETH')
})

test('[9] preço muda sem o evento chegar: a recotação antes do envio barra a compra', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock)
  await connectWallet(page)
  await openReview(page)
  await mock.dropConnection()
  await expect(page.getByTestId('realtime-status')).toHaveAttribute('data-status', 'reconnecting')
  await mock.updateNft(APE, { price: '2.00' })
  await confirmButton(page).click()
  await expect(review(page)).toContainText('A cotação mudou.')
  expect(await orders(mock)).toHaveLength(0)
})

test('[9] preço muda no instante do envio: 409 mostra o diff e não cria pedido', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock)
  await connectWallet(page)
  await openReview(page)
  await mock.setScenario('checkout-price-changed')
  await confirmButton(page).click()
  await expect(review(page)).toContainText('A cotação mudou.')
  await expect(review(page)).toContainText('1.31 ETH')
  expect(await orders(mock)).toHaveLength(0)
  await review(page).getByRole('button', { name: 'Aceitar novos valores' }).click()
  await confirmButton(page).click()
  await expect(heading(page, CONFIRMED)).toBeVisible()
})

test('[9] edição esgota no instante do envio: compra barrada, item preservado', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock)
  await connectWallet(page)
  await openReview(page)
  await mock.setScenario('checkout-sold-out')
  await confirmButton(page).click()
  await expect(review(page)).toContainText('esgotado')
  await expect(review(page)).toContainText('Há itens indisponíveis.')
  await expect(review(page).getByRole('button', { name: 'Aceitar novos valores' })).toBeDisabled()
  await review(page).getByRole('button', { name: 'Voltar' }).click()
  await expect(page.getByRole('button', { name: 'Revisar compra' })).toBeDisabled()
  expect(await orders(mock)).toHaveLength(0)
  await page.getByRole('link', { name: 'Ajuste o carrinho' }).click()
  await expect(line(page, /Emerald Ape/)).toContainText('Edição esgotada')
})

test('[10] pedido pendente: queda do socket, refresh e retomada sem nova compra', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock)
  await mock.setScenario('payment-pending')
  await buy(page)
  await expect(heading(page, PENDING)).toBeVisible()
  const [order] = await orders(mock)

  // Coming back to the payment leads to the same order.
  await page.goto('/pagamento')
  await expect(page).toHaveURL(`/pedido/${order.id}`)
  await expect(heading(page, PENDING)).toBeVisible()
  await connected(page)

  // Settled while the socket is down: the event is lost, the reconnection reads it from REST.
  await mock.dropConnection()
  await expect(page.getByTestId('realtime-status')).toHaveAttribute('data-status', 'reconnecting')
  await mock.settleOrder(order.id, 'confirm')
  await expect(heading(page, PENDING)).toBeVisible()
  await mock.restoreConnection()
  await connected(page)
  await expect(heading(page, CONFIRMED)).toBeVisible()
  expect(await orders(mock)).toHaveLength(1)

  // Terminal: nothing left to resume, and the cart was emptied.
  await page.goto('/pagamento')
  await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
})

test('[10] order.updated duplicado não regride nem repete efeitos; terminal não muda', async ({
  page,
  mock,
}) => {
  await openCheckout(page, mock)
  await mock.setScenario('payment-pending')
  await buy(page)
  await expect(heading(page, PENDING)).toBeVisible()
  await connected(page)
  const [order] = await orders(mock)
  await mock.settleOrder(order.id, 'reject')
  await expect(heading(page, REJECTED)).toBeVisible()

  await mock.emitDuplicate()
  await mock.settleOrder(order.id, 'confirm')
  // The next event arrives after both, on the same socket.
  await mock.updateNft(APE, { price: '1.77' })
  await expect(page.getByTestId('realtime-announcer')).toContainText('1.77 ETH')
  await expect(heading(page, REJECTED)).toBeVisible()
  await page.reload()
  await expect(heading(page, REJECTED)).toBeVisible()
})

test('[10] pedido de outra conta não existe para quem não é dono', async ({ page, mock }) => {
  await openCheckout(page, mock)
  await mock.setScenario('payment-pending')
  await buy(page)
  await expect(heading(page, PENDING)).toBeVisible()
  const [order] = await orders(mock)

  await mock.loginAs('bruno@kurio.dev')
  await expect(heading(page, 'Pedido não encontrado')).toBeVisible()
  await connected(page)
  await mock.settleOrder(order.id, 'confirm')
  await mock.updateNft(APE, { price: '1.88' })
  await expect(page.getByTestId('realtime-announcer')).toContainText('1.88 ETH')
  await expect(heading(page, 'Pedido não encontrado')).toBeVisible()
  await expect(page.getByText('Seu pedido foi confirmado.')).toHaveCount(0)
})

test('[12] pagamento lento mostra skeleton e se recupera de falha', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50')
  await mock.setScenario('slow')
  await page.goto('/pagamento')
  await expect(page.getByText('Carregando o pagamento…')).toBeAttached()
  await expect(page.getByLabel('Nome de exibição')).toBeVisible({ timeout: 15_000 })
  await mock.setScenario('forbidden')
  await page.goto('/pagamento')
  await expect(page.getByRole('button', { name: 'Tentar novamente' }).first()).toBeVisible()
  await mock.setScenario('default')
  await page.getByRole('button', { name: 'Tentar novamente' }).first().click()
  await expect(page.getByLabel('Nome de exibição')).toBeVisible()
})

for (const width of [390, 720, 768, 1440]) {
  test(`compra sem overflow horizontal em ${width}px @desktop`, async ({ page, mock }) => {
    await page.setViewportSize({ width, height: 900 })
    await openCheckout(page, mock)
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(await overflow()).toBeLessThanOrEqual(0)
    await page.goto('/carrinho')
    await expect(total(page)).toBeVisible()
    expect(await overflow()).toBeLessThanOrEqual(0)
    await page.goto('/pagamento')
    await buy(page)
    await expect(heading(page, CONFIRMED)).toBeVisible()
    expect(await overflow()).toBeLessThanOrEqual(0)
  })
}
