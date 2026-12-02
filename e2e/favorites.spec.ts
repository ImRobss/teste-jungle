import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'

const heart = (page: Page, name: string) =>
  page
    .getByTestId('nft-grid')
    .getByRole('article', { name })
    .getByRole('button', { name: `Favoritar ${name}` })

test('[4] favoritar persiste após refresh e aparece na página de favoritos', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await expect(heart(page, 'Emerald Ape #042')).toHaveAttribute('aria-pressed', 'true')

  const sage = heart(page, 'Sage Nomad #009')
  await expect(sage).toHaveAttribute('aria-pressed', 'false')
  await sage.focus()
  await page.keyboard.press('Enter')
  await expect(sage).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Sage Nomad #009 foi para os favoritos.')).toBeVisible()
  await expect(sage).toBeFocused()

  await page.reload()
  await expect(heart(page, 'Sage Nomad #009')).toHaveAttribute('aria-pressed', 'true')

  await page.goto('/favoritos')
  await expect(page.getByRole('heading', { level: 3 })).toHaveText([
    'Sage Nomad #009',
    'Emerald Ape #042',
    'Violet Nomad #314',
  ])
})

test('[4] falha ao favoritar desfaz o estado otimista e permite tentar de novo', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  const sage = heart(page, 'Sage Nomad #009')
  await expect(heart(page, 'Emerald Ape #042')).toHaveAttribute('aria-pressed', 'true')

  // Holds the answer so the optimistic state is observable before the failure.
  await mock.setScenario('slow')
  await sage.click()
  await expect(sage).toHaveAttribute('aria-pressed', 'true', { timeout: 1000 })
  await expect(sage).toHaveAttribute('aria-disabled', 'true')
  await expect(page.getByText('Sage Nomad #009 foi para os favoritos.')).toBeVisible()

  await mock.setScenario('favorites-fail')
  await sage.click()
  await expect(
    page.getByText('Não foi possível remover Sage Nomad #009 dos favoritos.'),
  ).toBeVisible()
  await expect(sage).toHaveAttribute('aria-pressed', 'true')
  const neon = heart(page, 'Neon Vessel #552')
  await neon.click()
  await expect(page.getByText('Não foi possível favoritar Neon Vessel #552.')).toBeVisible()
  await expect(neon).toHaveAttribute('aria-pressed', 'false')

  await mock.setScenario('default')
  await expect(neon).toHaveAttribute('aria-disabled', 'false')
  await neon.click()
  await expect(page.getByText('Neon Vessel #552 foi para os favoritos.')).toBeVisible()
  await page.reload()
  await expect(heart(page, 'Neon Vessel #552')).toHaveAttribute('aria-pressed', 'true')
})

test('[4] remover da página de favoritos esvazia a lista', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/favoritos')
  await page.getByRole('button', { name: 'Favoritar Emerald Ape #042' }).click()
  await expect(page.getByRole('article', { name: 'Emerald Ape #042' })).toBeHidden()
  await page.getByRole('button', { name: 'Favoritar Violet Nomad #314' }).click()
  await expect(page.getByText('Você ainda não tem favoritos')).toBeVisible()
})

test('[4] visitante é convidado a entrar, e /favoritos exige sessão', async ({
  page,
  mock: _mock,
}) => {
  await heart(page, 'Sage Nomad #009').click()
  await expect(page.getByText('Entre para favoritar')).toBeVisible()
  await expect(heart(page, 'Sage Nomad #009')).toHaveAttribute('aria-pressed', 'false')
  await page.goto('/favoritos')
  await expect(page).toHaveURL(/\/login\?redirect=%2Ffavoritos/)
})

test('[3] sessão expirada: favoritos somem e a rota volta ao login', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/favoritos')
  await expect(page.getByRole('article', { name: 'Emerald Ape #042' })).toBeVisible()
  await mock.expireSessions()
  await page.getByRole('button', { name: 'Favoritar Emerald Ape #042' }).click()
  await expect(page).toHaveURL(/\/login\?redirect=%2Ffavoritos/)
  // In-app navigation (no reload): the private cache itself must be gone.
  await page.getByRole('link', { name: 'Kurio, página inicial' }).click()
  await expect(heart(page, 'Emerald Ape #042')).toHaveAttribute('aria-pressed', 'false')
})

// Covers the persisted data only (`loginAs` reloads). Switching users without a reload needs the
// login/logout UI of phase 3.
test('[3] após recarregar com outra conta, os favoritos são os dela', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await expect(heart(page, 'Emerald Ape #042')).toHaveAttribute('aria-pressed', 'true')
  await mock.loginAs('bruno@kurio.dev')
  await page.goto('/favoritos')
  await expect(page.getByText('Você ainda não tem favoritos')).toBeVisible()
})

test('[3] falha ao verificar a sessão não vira visitante e se recupera', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/?scenario=server-error')
  const banner = page.getByRole('alert').filter({ hasText: 'confirmar sua sessão' })
  await expect(banner).toBeVisible()

  // The catalog recovers first; the session is still unknown.
  await mock.setScenario('default')
  await page.getByRole('main').getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(heart(page, 'Emerald Ape #042')).toBeVisible()
  await expect(banner).toBeVisible()
  await banner.getByRole('button', { name: 'Verificar sessão' }).click()
  await expect(banner).toBeHidden()
  await expect(heart(page, 'Emerald Ape #042')).toHaveAttribute('aria-pressed', 'true')
})

test('[3] com a sessão indefinida, o coração tenta de novo em vez de pedir login', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/?scenario=server-error')
  await expect(page.getByText('Não foi possível confirmar sua sessão.')).toBeVisible()
  await mock.setScenario('default')
  await page.getByRole('main').getByRole('button', { name: 'Tentar novamente' }).click()
  await heart(page, 'Emerald Ape #042').click()
  await expect(page.getByText('Entre para favoritar')).toBeHidden()
  await expect(heart(page, 'Emerald Ape #042')).toHaveAttribute('aria-pressed', 'true')
})
