import { expect, test } from '@playwright/test'

/** No `mock` fixture here: these tests are about the mock layer failing to start. */
test('mostra erro acessível quando o service worker não inicia e recupera ao tentar de novo', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem('e2e:sw-failed')) return
    sessionStorage.setItem('e2e:sw-failed', '1')
    navigator.serviceWorker.register = () => Promise.reject(new Error('blocked by test'))
  })

  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Não foi possível iniciar a aplicação')

  // The worker registers normally from the second load on.
  await page.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Seja dono do futuro da arte digital',
  )
})
