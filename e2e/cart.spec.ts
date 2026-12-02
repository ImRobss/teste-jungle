import { expect, test } from './fixtures'
import { addToCart, APE, connected, line, total } from './purchase'

const ape = /Emerald Ape #042/

test('[5] visitante: quantidade, remoção, totais da API e persistência após refresh', async ({
  page,
  mock: _mock,
}) => {
  await addToCart(page, APE, '1/50', 2)
  await addToCart(page, 'kurio-314', '1/50')
  await page.goto('/carrinho')
  await expect(line(page, ape)).toContainText('2.38 ETH')
  // 2 × 1.19 + 1.39 + 0.016
  await expect(total(page)).toHaveText('3.786 ETH')
  await expect(page.getByRole('link', { name: 'Carrinho, 3 itens' })).toBeVisible()

  await line(page, ape).getByRole('button', { name: 'Aumentar quantidade' }).click()
  await expect(total(page)).toHaveText('4.976 ETH')
  await line(page, /Violet Nomad #314/)
    .getByRole('button', { name: /^Remover/ })
    .click()
  await expect(page.getByText('Violet Nomad #314 saiu do carrinho.')).toBeVisible()
  await expect(total(page)).toHaveText('3.586 ETH')
  await expect(page.getByRole('heading', { level: 1, name: 'Carrinho de NFTs' })).toBeFocused()

  await page.reload()
  await expect(line(page, ape).getByTestId('quantity')).toHaveText('3')
  await expect(total(page)).toHaveText('3.586 ETH')

  await line(page, ape)
    .getByRole('button', { name: /^Remover/ })
    .click()
  await expect(page.getByText('Seu carrinho está vazio')).toBeVisible()
})

test('[5] cupom: inválido, expirado, aplicado, refresh e remoção', async ({
  page,
  mock: _mock,
}) => {
  await addToCart(page, APE, '1/50', 2)
  await page.goto('/carrinho')
  await expect(total(page)).toHaveText('2.396 ETH')
  const field = page.getByLabel('Código promocional')
  const apply = page.getByRole('button', { name: 'Aplicar', exact: true })

  await apply.click()
  await expect(field).toHaveAccessibleDescription('Digite um código promocional')
  await field.fill('NADA')
  await apply.click()
  await expect(field).toHaveAccessibleDescription('Cupom inválido')
  await field.fill('LANCAMENTO5')
  await apply.click()
  await expect(field).toHaveAccessibleDescription('Este cupom expirou')
  await expect(total(page)).toHaveText('2.396 ETH')

  await field.fill('kurio10')
  await apply.click()
  await expect(page.getByText('Cupom KURIO10 aplicado.')).toBeVisible()
  // 2.38 − 10% + 0.016
  await expect(total(page)).toHaveText('2.158 ETH')
  await expect(page.getByTestId('quote-totals')).toContainText('(-) 0.238 ETH')

  await page.reload()
  await expect(total(page)).toHaveText('2.158 ETH')
  await page.getByRole('button', { name: 'Remover cupom KURIO10' }).click()
  await expect(total(page)).toHaveText('2.396 ETH')
})

test('[5] itens e cupom do visitante vão para a conta no login, somados uma vez', async ({
  page,
  mock,
}) => {
  // The account already has 1 unit of the same edition.
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50')
  await page.evaluate(() => localStorage.removeItem('kurio:session:token'))

  await addToCart(page, APE, '1/50', 2)
  await page.goto('/carrinho')
  await page.getByLabel('Código promocional').fill('KURIO10')
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click()
  await expect(page.getByText('Cupom KURIO10 aplicado.')).toBeVisible()
  await page.getByRole('link', { name: 'Conectar e finalizar' }).click()
  await expect(page).toHaveURL(/\/login\?redirect=%2Fpagamento/)
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('E-mail').fill('ana@kurio.dev')
  await dialog.getByLabel('Senha', { exact: true }).fill('Kurio2026!')
  await dialog.getByRole('button', { name: 'Entrar', exact: true }).click()

  await expect(page).toHaveURL('/pagamento')
  await expect(page.getByRole('list', { name: 'Itens do pedido' })).toContainText('(x 3)')
  // 3.57 − 10% + 0.016
  await expect(total(page)).toHaveText('3.229 ETH')

  await page.goto('/carrinho')
  await page.reload()
  await expect(line(page, ape).getByTestId('quantity')).toHaveText('3')
})

test('[5] merge com falha da API não perde nem duplica os itens', async ({ page, mock }) => {
  await addToCart(page, APE, '1/50', 2)
  await page.evaluate(() => {
    const auth = window.__mock?.login('bruno@kurio.dev')
    if (auth) localStorage.setItem('kurio:session:token', auth.token)
  })
  await page.goto('/carrinho')
  await expect(line(page, ape).getByTestId('quantity')).toHaveText('2')

  // Same items again as a visitor, but the API is down during the merge.
  await page.evaluate(() => localStorage.removeItem('kurio:session:token'))
  await addToCart(page, APE, '1/50')
  await mock.setScenario('server-error')
  await page.evaluate(() => {
    const auth = window.__mock?.login('bruno@kurio.dev')
    if (auth) localStorage.setItem('kurio:session:token', auth.token)
  })
  await page.goto('/carrinho')
  await expect(page.getByText('Não foi possível carregar o carrinho')).toBeVisible()
  await mock.setScenario('default')
  await page.reload()
  await expect(line(page, ape).getByTestId('quantity')).toHaveText('3')
  await page.reload()
  await expect(line(page, ape).getByTestId('quantity')).toHaveText('3')
})

test('[5] conta: cliques rápidos, limite da edição e falha com volta da quantidade', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50')
  await page.goto('/carrinho')
  const more = line(page, ape).getByRole('button', { name: 'Aumentar quantidade' })
  const quantity = line(page, ape).getByTestId('quantity')
  await expect(total(page)).toHaveText('1.206 ETH')
  for (let i = 0; i < 4; i++) await more.click()
  await expect(quantity).toHaveText('5')
  await expect(total(page)).toHaveText('5.966 ETH')
  // Shown at once; the server gets the changes one by one.
  await expect
    .poll(async () => JSON.stringify(((await mock.state()) as { carts: object }).carts))
    .toContain('"quantity":5')
  await page.reload()
  await expect(quantity).toHaveText('5')
  await expect(total(page)).toHaveText('5.966 ETH')

  await mock.setScenario('offline')
  await more.click()
  await expect(page.getByText('Não foi possível alterar a quantidade.')).toBeVisible()
  await expect(quantity).toHaveText('5')
  await line(page, ape)
    .getByRole('button', { name: /^Remover/ })
    .click()
  await expect(page.getByText('Não foi possível remover o item.')).toBeVisible()
  await expect(line(page, ape)).toBeVisible()

  await mock.setScenario('default')
  for (let i = 0; i < 5; i++) await more.click()
  await expect(quantity).toHaveText('10')
  await expect(more).toHaveAttribute('aria-disabled', 'true')
})

test('[9] preço e estoque mudam com o carrinho aberto: aviso, resumo e bloqueio', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await addToCart(page, APE, '1/50', 2)
  await page.goto('/carrinho')
  await expect(total(page)).toHaveText('2.396 ETH')
  await connected(page)

  await mock.updateNft(APE, { price: '1.50' })
  await expect(page.getByText('Os valores mudaram e o resumo foi atualizado')).toBeVisible()
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Preço de Emerald Ape #042' }),
  ).toContainText('1.19 ETH')
  await expect(total(page)).toHaveText('3.016 ETH')
  // Survives a refresh until acknowledged.
  await page.reload()
  await expect(page.getByText('Os valores mudaram e o resumo foi atualizado')).toBeVisible()
  await page.getByRole('button', { name: 'Entendi' }).click()
  await expect(page.getByText('Os valores mudaram e o resumo foi atualizado')).toBeHidden()

  const nft = await mock.getNft(APE)
  const edition = nft?.editions.find((e) => e.label === '1/50')
  if (!edition) throw new Error('fixture without 1/50')
  await connected(page)
  await mock.updateNft(APE, { editions: [{ id: edition.id, available: 1 }] })
  await expect(line(page, ape)).toContainText('Só há 1 por pedido. Reduza a quantidade.')
  await expect(page.getByRole('button', { name: 'Conectar e finalizar' })).toBeDisabled()
  await line(page, ape).getByRole('button', { name: 'Diminuir quantidade' }).click()
  await expect(page.getByRole('link', { name: 'Conectar e finalizar' })).toBeVisible()

  await mock.updateNft(APE, { editions: [{ id: edition.id, available: 0 }] })
  await expect(line(page, ape)).toContainText('Edição esgotada. Remova o item para continuar.')
  await expect(page.getByRole('button', { name: 'Conectar e finalizar' })).toBeDisabled()
})

test('[9] mudança durante a navegação avisa e leva ao carrinho atualizado', async ({
  page,
  mock,
}) => {
  await addToCart(page, APE, '1/50')
  await page.goto('/carrinho')
  await expect(total(page)).toHaveText('1.206 ETH')
  await page.getByRole('link', { name: 'Continuar explorando' }).click()
  await expect(page.getByTestId('nft-grid')).toBeVisible()
  await connected(page)

  await mock.updateNft(APE, { price: '2.00' })
  await expect(page.getByText('Este NFT está no seu carrinho.')).toBeVisible()
  await page.getByRole('button', { name: 'Ver carrinho' }).click()
  await expect(page).toHaveURL('/carrinho')
  await expect(total(page)).toHaveText('2.016 ETH')
  await expect(page.getByText('Os valores mudaram e o resumo foi atualizado')).toBeVisible()

  // A change to something else is not the cart's business.
  await page.getByRole('link', { name: 'Continuar explorando' }).click()
  await expect(page.getByTestId('nft-grid')).toBeVisible()
  await mock.updateNft('kurio-314', { price: '9.00' })
  await expect(page.getByTestId('realtime-announcer')).toContainText('9.00 ETH')
  await expect(page.getByText(/Violet Nomad #314 mudou/).locator('visible=true')).toHaveCount(1)
})

test('[12] carrinho lento mostra skeletons; falha da cotação se recupera', async ({
  page,
  mock,
}) => {
  await addToCart(page, APE, '1/50')
  await mock.setScenario('slow')
  await page.goto('/carrinho')
  await expect(page.getByText('Carregando o carrinho…')).toBeAttached()
  await expect(page.getByText('Calculando o resumo…')).toBeAttached()
  await expect(total(page)).toHaveText('1.206 ETH')

  await mock.setScenario('offline')
  await line(page, ape).getByRole('button', { name: 'Aumentar quantidade' }).click()
  await expect(page.getByText('Não foi possível calcular o resumo')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Conectar e finalizar' })).toBeDisabled()
  await mock.setScenario('default')
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(total(page)).toHaveText('2.396 ETH')
})

test('[11] carrinho por teclado @desktop', async ({ page, mock: _mock }) => {
  await addToCart(page, APE, '1/50')
  await page.goto('/carrinho')
  await expect(total(page)).toHaveText('1.206 ETH')
  const more = line(page, ape).getByRole('button', { name: 'Aumentar quantidade' })
  await more.focus()
  await page.keyboard.press('Enter')
  await expect(line(page, ape).getByTestId('quantity')).toHaveText('2')
  await expect(more).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(line(page, ape).getByRole('button', { name: /^Remover/ })).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Código promocional')).toBeFocused()
  await page.keyboard.type('KURIO10')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Cupom KURIO10 aplicado.')).toBeVisible()
})

test('[5] reenviar o mesmo merge não soma de novo @desktop', async ({ page, mock: _mock }) => {
  const quantities = await page.evaluate(async () => {
    const token = window.__mock?.login('bruno@kurio.dev').token ?? ''
    const merge = async (key: string) => {
      const res = await fetch('/api/cart/merge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'Idempotency-Key': key,
        },
        body: JSON.stringify({
          items: [{ nftId: 'kurio-042', editionId: 'kurio-042-1-50', quantity: 2 }],
        }),
      })
      const body = (await res.json()) as { cart: { items: { quantity: number }[] } }
      return body.cart.items.map((i) => i.quantity)
    }
    return [await merge('merge-key-1'), await merge('merge-key-1'), await merge('merge-key-2')]
  })
  expect(quantities).toEqual([[2], [2], [4]])
})
