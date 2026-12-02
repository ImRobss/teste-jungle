import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'
import { addToCart, APE, total } from './purchase'

/**
 * Visual regression. Baselines come from the official Playwright container (`pnpm test:visual`),
 * so these tests only run there: another OS rasterizes text differently.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' } })

async function settle(page: Page) {
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 10_000 })
  await expect(page.locator('[aria-busy="true"]')).toHaveCount(0)
  await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
  await page.evaluate(async () => {
    const images = [...document.images]
    for (const image of images) image.loading = 'eager'
    await Promise.all(images.map((image) => image.decode()))
    await document.fonts.ready
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    window.scrollTo(0, 0)
  })
}

async function snapshot(page: Page, name: string) {
  await settle(page)
  // A window as tall as the page: fixed bars stay at the end instead of covering the content.
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  await page.setViewportSize({ width: page.viewportSize()?.width ?? 0, height })
  await expect(page).toHaveScreenshot(`${name}.png`, {
    fullPage: true,
    animations: 'disabled',
    caret: 'hide',
    // Absolute: a ratio of such tall pages would let a whole button change unnoticed.
    maxDiffPixels: 60,
  })
}

test('início @visual', async ({ page, mock: _mock }) => {
  await expect(page.getByTestId('nft-grid').getByRole('article').first()).toBeVisible()
  await snapshot(page, 'inicio')
})

test('detalhe @visual', async ({ page, mock: _mock }) => {
  await page.goto(`/nft/${APE}`)
  await expect(page.getByRole('heading', { name: 'Mais desta coleção' })).toBeVisible()
  await snapshot(page, 'detalhe')
})

async function fillCart(page: Page) {
  await addToCart(page, APE, '1/50', 2)
  await addToCart(page, 'kurio-314', '1/50', 5)
  await addToCart(page, 'kurio-088', '1/50', 3)
}

test('carrinho @visual', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await fillCart(page)
  await page.goto('/carrinho')
  await expect(total(page)).toHaveText('14.716 ETH')
  await expect(page.getByRole('heading', { name: 'Colecionadores também viram' })).toBeVisible()
  await snapshot(page, 'carrinho')
})

test('pagamento @visual', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await fillCart(page)
  await page.goto('/pagamento')
  await expect(total(page)).toHaveText('14.716 ETH')
  await snapshot(page, 'pagamento')
})
