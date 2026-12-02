import { expect, test } from '@playwright/test'

// Tags: `@desktop` runs only in the desktop project, `@mobile` only in the mobile one
// (filtered in playwright.config.ts). Untagged tests run in both.

test.describe('smoke', () => {
  test('home renders header, catalog skeleton and footer', async ({ page }) => {
    await page.goto('/?scenario=slow')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      /seja dono do futuro da arte digital/i,
    )
    await expect(page.getByRole('link', { name: 'Kurio, página inicial' })).toBeVisible()
    const skeleton = page.getByTestId('nft-card-skeleton').first()
    await expect(skeleton).toBeVisible()
    await expect(page.getByRole('status').filter({ has: skeleton })).toHaveAttribute(
      'aria-busy',
      'true',
    )
    await expect(page.getByTestId('site-footer')).toBeAttached()
  })

  test('deep link survives a hard refresh (SPA rewrite)', async ({ page }) => {
    await page.goto('/nft/kurio-042')
    await expect(page.getByRole('heading', { name: 'Emerald Ape #042', level: 1 })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Emerald Ape #042', level: 1 })).toBeVisible()
  })

  test('unknown route shows 404', async ({ page }) => {
    await page.goto('/rota-que-nao-existe')
    await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
  })

  test('self-hosted Roboto Mono is applied', async ({ page }) => {
    const fontResponse = page.waitForResponse((r) =>
      r.url().endsWith('/fonts/roboto-mono-latin.woff2'),
    )
    await page.goto('/')
    expect((await fontResponse).ok()).toBe(true)
    const faces = await page.evaluate(async () => {
      const loaded = await document.fonts.load('16px "Roboto Mono"', 'Kurio')
      return loaded.map((f) => f.status)
    })
    expect(faces).toContain('loaded')
    const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily)
    expect(family).toContain('Roboto Mono')
  })
})

test.describe('responsive', () => {
  // 390/768/1440 from PLANO §2.10; 720 ≈ a 1440px screen at 200% zoom.
  for (const width of [390, 720, 768, 1440]) {
    test(`no horizontal overflow at ${width}px @desktop`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      for (const path of ['/', '/nft/kurio-042', '/carrinho', '/rota-inexistente']) {
        await page.goto(path)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        )
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0)
      }
    })
  }

  test('no horizontal overflow on a phone @mobile', async ({ page }) => {
    await page.goto('/')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
})

test.describe('skeleton', () => {
  test('shimmer animates by default', async ({ page }) => {
    await page.goto('/?scenario=slow')
    const anim = await page
      .locator('[data-slot="skeleton"]')
      .first()
      .evaluate((el) => getComputedStyle(el).animationName)
    expect(anim).toBe('shimmer')
  })

  test('shimmer is disabled with prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/?scenario=slow')
    const style = await page
      .locator('[data-slot="skeleton"]')
      .first()
      .evaluate((el) => {
        const s = getComputedStyle(el)
        return { anim: s.animationName, image: s.backgroundImage }
      })
    expect(style.anim).toBe('none')
    expect(style.image).toBe('none')
  })

  test('card skeleton keeps the square 15px-radius artwork box', async ({ page }) => {
    await page.goto('/?scenario=slow')
    const art = page
      .getByTestId('nft-card-skeleton')
      .first()
      .locator('[data-slot="skeleton"]')
      .first()
    const box = await art.boundingBox()
    expect(box).not.toBeNull()
    expect(Math.abs((box?.width ?? 0) - (box?.height ?? 0))).toBeLessThanOrEqual(1)
    expect(await art.evaluate((el) => getComputedStyle(el).borderRadius)).toBe('15px')
  })
})

test.describe('navigation', () => {
  test('desktop header menu @desktop', async ({ page }) => {
    await page.goto('/')
    const nav = page.getByRole('navigation', { name: 'Principal' })
    const home = nav.getByRole('link', { name: 'Início' })
    await expect(home).toHaveAttribute('aria-current', 'page')
    await expect(home).toHaveAttribute('data-status', 'active')
    await nav.getByRole('button', { name: 'Criadores' }).click()
    await expect(page.getByText('Criadores: em breve')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeHidden()
    await expect(page.getByTestId('mobile-tab-bar')).toBeHidden()
  })

  test('mobile tab bar navigates and marks the active tab @mobile', async ({ page }) => {
    await page.goto('/')
    const bar = page.getByTestId('mobile-tab-bar')
    await expect(bar).toBeVisible()
    await expect(bar.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page')
    await bar.getByRole('link', { name: 'Carrinho' }).click()
    await expect(page).toHaveURL(/\/carrinho$/)
    await expect(bar.getByRole('link', { name: 'Carrinho' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await bar.getByRole('button', { name: 'Escanear NFT' }).click()
    await expect(page.getByText('Escanear NFT: em breve')).toBeVisible()
  })

  test('mobile drawer traps focus, navigates and closes @mobile', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeHidden()

    const trigger = page.getByRole('button', { name: 'Abrir menu' })
    await trigger.click()
    const drawer = page.getByRole('dialog', { name: 'Kurio' })
    await expect(drawer).toBeVisible()

    // Focus stays inside the dialog while tabbing.
    for (let i = 0; i < 12; i++) await page.keyboard.press('Tab')
    expect(await drawer.evaluate((el) => el.contains(document.activeElement))).toBe(true)

    await drawer.getByRole('link', { name: 'Carteiras' }).click()
    await expect(page).toHaveURL(/\/carteiras$/)
    await expect(drawer).toBeHidden()

    // Esc closes and returns focus to the trigger.
    await trigger.click()
    await expect(drawer).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(drawer).toBeHidden()
    await expect(trigger).toBeFocused()
  })
})
