import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'

const grid = (page: Page) => page.getByTestId('nft-grid')
const names = (page: Page) => grid(page).getByRole('heading', { level: 3 })
const count = (page: Page) => page.getByTestId('result-count')
const searchBox = (page: Page) => page.getByRole('textbox', { name: 'Buscar NFTs' })

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 0) < 1024

/** Runs `action` on the filters: sidebar on desktop, sheet on phones. */
async function withFilters(
  page: Page,
  action: (filters: ReturnType<Page['getByRole']>) => Promise<void>,
) {
  if (!isMobile(page)) {
    await action(page.getByRole('complementary', { name: 'Filtros' }))
    return
  }
  await page.getByRole('button', { name: /^Filtros/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Filtros' })
  await action(sheet)
  await sheet.getByRole('button', { name: /^Ver resultados/ }).click()
  await expect(sheet).toBeHidden()
}

async function sortBy(page: Page, option: string) {
  await page.getByRole('combobox', { name: /Ordenar por/ }).click()
  await page.getByRole('option', { name: option }).click()
}

test.beforeEach(async ({ page, mock: _mock }) => {
  await expect(count(page)).toHaveText('48 resultados')
})

test('[1] busca com debounce, filtros combinados e página reiniciada', async ({ page }) => {
  await page.getByRole('link', { name: 'Página 2' }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(page.getByRole('link', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page')

  await withFilters(page, (f) => f.getByText(/^Arte digital/).click())
  await expect(page).toHaveURL(/collections=arte-digital/)
  await expect(page).not.toHaveURL(/page=/)
  await expect(count(page)).toHaveText('6 resultados')

  await withFilters(page, async (f) => {
    await f.getByText(/^Fotografia/).click()
    await f.getByText(/^Ethereum/).click()
  })
  await expect(page).toHaveURL(/collections=arte-digital,fotografia/)
  await expect(page).toHaveURL(/networks=ethereum/)
  await expect(count(page)).not.toHaveText('6 resultados')
  await expect(names(page).first()).toBeVisible()

  await searchBox(page).fill('emerald')
  await expect(page).toHaveURL(/q=emerald/)
  await expect(count(page)).toHaveText('1 resultado')
  await expect(names(page)).toHaveText(['Emerald Ape #042'])
})

test('[1] faixa de preço por teclado e ordenação', async ({ page }) => {
  await withFilters(page, async (f) => {
    await f.getByRole('slider', { name: 'Preço mínimo' }).focus()
    for (let i = 0; i < 120; i++) await page.keyboard.press('PageUp') // 0.10 ETH each
    await expect(f.getByText('Preço: 12.02 - 12.30 ETH')).toBeVisible()
    await expect(page).not.toHaveURL(/minPrice/)
    await f.getByRole('button', { name: 'Aplicar' }).click()
  })
  await expect(page).toHaveURL(/minPrice=12\.02/)
  await expect(names(page)).toHaveText(['Velvet Monarch #512'])

  await withFilters(page, (f) => f.getByRole('button', { name: 'Limpar filtros' }).click())
  await expect(count(page)).toHaveText('48 resultados')

  await sortBy(page, 'Maior preço')
  await expect(page).toHaveURL(/sort=price-desc/)
  await expect(names(page).first()).toHaveText('Velvet Monarch #512')
  await sortBy(page, 'Menor preço')
  await expect(names(page).first()).toHaveText('Amber Drift #301')
})

test('[1] estado restaurado por refresh, histórico e acesso direto', async ({ page }) => {
  await searchBox(page).fill('golden')
  await expect(page).toHaveURL(/q=golden/)
  await expect(count(page)).toHaveText('4 resultados')
  await sortBy(page, 'Menor preço')
  await expect(names(page).first()).toHaveText('Golden Signal #160')

  await page.reload()
  await expect(searchBox(page)).toHaveValue('golden')
  await expect(names(page).first()).toHaveText('Golden Signal #160')

  await names(page).first().getByRole('link').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Golden Signal #160' })).toBeVisible()
  await page.goBack()
  await expect(names(page).first()).toHaveText('Golden Signal #160')

  await page.goBack()
  await expect(page).not.toHaveURL(/sort=/)
  await expect(names(page).first()).toHaveText('Golden Beat #207')
  await page.goBack()
  await expect(searchBox(page)).toHaveValue('')
  await expect(count(page)).toHaveText('48 resultados')
  await page.goForward()
  await expect(searchBox(page)).toHaveValue('golden')
  await expect(count(page)).toHaveText('4 resultados')

  // Deep link, with invalid params falling back to the defaults.
  await page.goto('/?tab=new&sort=xyz&minPrice=abc&page=2')
  await expect(count(page)).toHaveText('12 resultados')
  await expect(page.getByRole('link', { name: 'Página 2' })).toHaveAttribute('aria-current', 'page')
  await expect(names(page)).toHaveCount(3)
})

test('[1] resposta antiga e lenta não substitui a busca mais recente', async ({ page, mock }) => {
  await mock.setScenario('out-of-order') // 1st request slow (1.5 s), 2nd fast
  const slow = page.waitForRequest((r) => r.url().includes('q=golden'))
  const cancelled = page.waitForEvent('requestfailed', (r) => r.url().includes('q=golden'))
  await searchBox(page).fill('golden')
  await slow
  await searchBox(page).fill('emerald')
  await expect(names(page)).toHaveText(['Emerald Ape #042'])
  await cancelled
  await expect(names(page)).toHaveText(['Emerald Ape #042'])
  await expect(page).toHaveURL(/q=emerald/)
})

test('[1] resultado vazio oferece limpar busca e filtros', async ({ page }) => {
  await searchBox(page).fill('inexistente')
  await expect(page.getByText('Nenhum NFT encontrado')).toBeVisible()
  await page.getByRole('button', { name: 'Limpar busca e filtros' }).click()
  await expect(count(page)).toHaveText('48 resultados')
  await expect(searchBox(page)).toHaveValue('')
})

test('[9] nft.updated atualiza preço e disponibilidade do card; evento antigo é ignorado', async ({
  page,
  mock,
}) => {
  await expect(page.getByTestId('realtime-status')).toHaveAttribute('data-status', 'connected')
  const card = grid(page).getByRole('article', { name: 'Emerald Ape #042' })
  await mock.updateNft('kurio-042', { price: '1.29' })
  await expect(card).toContainText('1.29 ETH')

  await mock.emitStale('kurio-042')
  await mock.updateNft('kurio-009', { price: '7.77' })
  await expect(grid(page).getByRole('article', { name: 'Sage Nomad #009' })).toContainText(
    '7.77 ETH',
  )
  await expect(card).toContainText('1.29 ETH')

  const nft = await mock.getNft('kurio-042')
  await mock.updateNft('kurio-042', {
    editions: (nft?.editions ?? []).map((e) => ({ id: e.id, available: 0 })),
  })
  await expect(card).toContainText('Esgotado')
})

test('[10] mudança perdida na queda do socket é reconciliada por REST na reconexão', async ({
  page,
  mock,
}) => {
  const status = page.getByTestId('realtime-status')
  await expect(status).toHaveAttribute('data-status', 'connected')
  const card = grid(page).getByRole('article', { name: 'Emerald Ape #042' })
  await mock.dropConnection()
  await expect(status).toHaveAttribute('data-status', 'reconnecting')
  await mock.updateNft('kurio-042', { price: '2.00' })
  await expect(card).toContainText('1.19 ETH')
  await mock.restoreConnection()
  await expect(card).toContainText('2.00 ETH', { timeout: 10_000 })
})

test('[11] filtros e drawer operáveis por teclado, com foco devolvido', async ({ page }) => {
  if (isMobile(page)) {
    const trigger = page.getByRole('button', { name: 'Filtros' })
    await trigger.focus()
    await page.keyboard.press('Enter')
    const sheet = page.getByRole('dialog', { name: 'Filtros' })
    await expect(sheet).toBeVisible()
    for (let i = 0; i < 25; i++) await page.keyboard.press('Tab')
    expect(await sheet.evaluate((el) => el.contains(document.activeElement))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await expect(trigger).toBeFocused()
    return
  }
  await page.getByRole('link', { name: 'Buscar NFTs' }).click()
  await expect(searchBox(page)).toBeFocused()
  const music = page.getByRole('checkbox', { name: /^Música/ })
  await music.focus()
  await page.keyboard.press('Space')
  await expect(page).toHaveURL(/collections=musica/)
  await expect(music).toBeChecked()
  await expect(music).toBeFocused()
})

test('[12] skeletons no carregamento lento, sem pular o layout', async ({ page }) => {
  await page.goto('/?scenario=slow')
  const skeleton = page.getByTestId('nft-card-skeleton').first()
  await expect(skeleton).toBeVisible()
  await expect(page.getByTestId('hero-skeleton')).toBeVisible()
  const before = await skeleton.boundingBox()
  const card = grid(page).getByRole('article').first()
  await expect(card).toBeVisible({ timeout: 10_000 })
  const after = await card.boundingBox()
  expect(Math.abs((after?.height ?? 0) - (before?.height ?? 0))).toBeLessThanOrEqual(2)
  expect(Math.abs((after?.y ?? 0) - (before?.y ?? 0))).toBeLessThanOrEqual(2)
})

test('[12] falha do catálogo mostra erro e recupera ao tentar de novo', async ({ page, mock }) => {
  await mock.setScenario('catalog-error') // the first two GET /nfts fail
  await sortBy(page, 'Nome (A–Z)')
  const alert = page.getByRole('alert')
  await expect(alert).toContainText('Não foi possível carregar o catálogo')
  await alert.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(alert).toContainText('Serviço temporariamente indisponível')
  await expect(alert.getByRole('button', { name: 'Tentar novamente' })).toBeEnabled()
  await alert.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(count(page)).toHaveText('48 resultados')
  await expect(names(page).first()).toHaveText(/^A/)
})

test('[12] sem conexão: erro com nova tentativa no catálogo', async ({ page, mock }) => {
  await page.goto('/?scenario=offline')
  await expect(page.getByRole('alert')).toContainText('Sem conexão com o servidor')
  await mock.setScenario('default')
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(count(page)).toHaveText('48 resultados')
})
