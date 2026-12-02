import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'

const PASSWORD = 'Kurio2026!'

const dialog = (page: Page) => page.getByRole('dialog')

async function fillLogin(page: Page, email: string, password = PASSWORD) {
  await dialog(page).getByLabel('E-mail').fill(email)
  await dialog(page).getByLabel('Senha', { exact: true }).fill(password)
  await dialog(page).getByRole('button', { name: 'Entrar', exact: true }).click()
}

/** Account entry point: header on desktop, drawer on phones. */
async function openAccountMenu(page: Page) {
  const menu = page.getByRole('button', { name: 'Abrir menu' })
  if ((page.viewportSize()?.width ?? 0) < 1024) await menu.click()
}

async function logoutFromPage(page: Page) {
  await page
    .getByRole('navigation', { name: 'Minha conta' })
    .getByRole('button', { name: 'Sair' })
    .click()
  await expect(page.getByText('Você saiu da sua conta.')).toBeVisible()
  await expect(page).toHaveURL('/')
}

test('[3] login volta à rota pedida e a sessão sobrevive ao refresh', async ({
  page,
  mock: _mock,
}) => {
  await page.goto('/carteiras')
  await expect(page).toHaveURL(/\/login\?redirect=%2Fcarteiras/)
  await fillLogin(page, 'ana@kurio.dev')
  await expect(page).toHaveURL('/carteiras')
  await expect(page.getByText('Olá, Ana Colecionadora!')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Carteira principal' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Carteira principal' })).toBeVisible()

  // A logged in user has nothing to do on the login.
  await page.goto('/login?redirect=%2Fperfil')
  await expect(page).toHaveURL('/perfil')
})

test('[3] login devolve o visitante à página pública em que estava', async ({
  page,
  mock: _mock,
}) => {
  await page.goto('/nft/kurio-042')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Emerald Ape #042')
  await openAccountMenu(page)
  await page.getByRole('link', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/login\?redirect=%2Fnft%2Fkurio-042/)
  await dialog(page).getByRole('button', { name: 'Fechar' }).click()
  await expect(page).toHaveURL('/nft/kurio-042')

  await openAccountMenu(page)
  await page.getByRole('link', { name: 'Entrar', exact: true }).click()
  await fillLogin(page, 'ana@kurio.dev')
  await expect(page).toHaveURL('/nft/kurio-042')
  // No reload: the realtime socket now belongs to the user.
  await expect(page.getByRole('button', { name: 'Favoritar Emerald Ape #042' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

test('[3] login recusa credenciais erradas e se recupera de falha da API', async ({
  page,
  mock,
}) => {
  await page.goto('/login')
  await fillLogin(page, 'ana@kurio.dev', 'senha-errada1')
  await expect(dialog(page).getByRole('alert')).toHaveText('E-mail ou senha incorretos.')

  await mock.setScenario('offline')
  await fillLogin(page, 'ana@kurio.dev')
  await expect(dialog(page).getByRole('alert')).toContainText('Sem conexão com o servidor')

  await mock.setScenario('default')
  await fillLogin(page, 'ana@kurio.dev')
  await expect(page).toHaveURL('/')
  await openAccountMenu(page)
  await expect(page.getByRole('link', { name: 'Minha conta, Ana Colecionadora' })).toBeVisible()
})

test('[3] um redirect externo é ignorado', async ({ page, mock: _mock }) => {
  await page.goto('/login?redirect=https%3A%2F%2Fexample.com%2F')
  await fillLogin(page, 'ana@kurio.dev')
  await expect(page).toHaveURL('/')
})

test('[3] cadastro valida, trata conflito, cria a conta e entra', async ({ page, mock }) => {
  await page.goto('/cadastro?redirect=%2Fperfil')
  const form = dialog(page)
  const submit = form.getByRole('button', { name: /^Criar (conta|perfil)$/ })
  await submit.click()
  await expect(form.getByLabel('Nome de usuário')).toHaveAccessibleDescription(
    'Use pelo menos 3 caracteres',
  )
  await expect(form.getByLabel('Nome de usuário')).toBeFocused()

  await form.getByLabel('Nome de usuário').fill('caio')
  await form.getByLabel('E-mail').fill('ana@kurio.dev')
  await form.getByLabel('Senha', { exact: true }).fill('Segredo123')
  await form.getByLabel('Confirmar senha', { exact: true }).fill('Segredo124')
  await submit.click()
  await expect(form.getByLabel('Confirmar senha', { exact: true })).toHaveAccessibleDescription(
    'As senhas não são iguais',
  )

  await form.getByLabel('Confirmar senha', { exact: true }).fill('Segredo123')
  await submit.click()
  await expect(form.getByLabel('E-mail')).toHaveAccessibleDescription(
    'Este e-mail já está cadastrado',
  )
  await expect(form.getByLabel('E-mail')).toBeFocused()

  await form.getByLabel('E-mail').fill('caio@kurio.dev')
  await form.getByLabel('Nome de usuário').fill('bruno.nft')
  await submit.click()
  await expect(form.getByLabel('Nome de usuário')).toHaveAccessibleDescription(
    'Este nome de usuário já existe',
  )

  await form.getByLabel('Nome de usuário').fill('caio')
  await submit.click()
  await expect(page).toHaveURL('/perfil')
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveValue('caio@kurio.dev')

  // The password never reaches the mock storage in clear text.
  expect(JSON.stringify(await mock.state())).not.toContain('Segredo123')

  await logoutFromPage(page)
  await page.goto('/login')
  await fillLogin(page, 'caio@kurio.dev', 'Segredo123')
  await expect(page).toHaveURL('/')
})

test('[3] conflito de cadastro sem campo na resposta aparece no e-mail', async ({ page, mock }) => {
  await mock.setScenario('register-conflict')
  await page.goto('/cadastro')
  const form = dialog(page)
  await form.getByLabel('Nome de usuário').fill('caio')
  await form.getByLabel('E-mail').fill('caio@kurio.dev')
  await form.getByLabel('Senha', { exact: true }).fill('Segredo123')
  await form.getByLabel('Confirmar senha', { exact: true }).fill('Segredo123')
  await form.getByRole('button', { name: /^Criar (conta|perfil)$/ }).click()
  await expect(form.getByLabel('E-mail')).toHaveAccessibleDescription(
    'Este e-mail já está cadastrado.',
  )
})

test('[3] sessão expirada no perfil: volta ao login e retoma a rota', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/perfil')
  await page.getByLabel('Nome de exibição').fill('Ana Nova')
  await mock.expireSessions()
  await page.getByRole('button', { name: 'Salvar', exact: true }).click()
  await expect(page).toHaveURL(/\/login\?redirect=%2Fperfil/)
  await expect(page.getByText('Sua sessão terminou.')).toBeVisible()
  await fillLogin(page, 'ana@kurio.dev')
  await expect(page).toHaveURL('/perfil')
  // The refused change was not saved.
  await expect(page.getByLabel('Nome de exibição')).toHaveValue('Ana Colecionadora')
})

test('[3] logout e troca de usuário sem recarregar não vazam dados nem socket', async ({
  page,
  mock,
}) => {
  await page.goto('/login?redirect=%2Ffavoritos')
  await fillLogin(page, 'ana@kurio.dev')
  await expect(page.getByRole('article', { name: 'Emerald Ape #042' })).toBeVisible()
  await expect.poll(async () => (await mock.connections()).map((c) => c.userId)).toEqual(['u_ana'])
  // Marks the document: a reload would drop it.
  await page.evaluate(() => document.documentElement.setAttribute('data-same-document', ''))

  await openAccountMenu(page)
  await page.getByRole('link', { name: 'Minha conta, Ana Colecionadora' }).click()
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveValue('ana@kurio.dev')
  await page.evaluate(() => {
    localStorage.setItem('kurio:user:u_ana:probe', '1')
    sessionStorage.setItem('kurio:user:u_ana:probe', '1')
  })
  await logoutFromPage(page)
  expect(
    await page.evaluate(() =>
      [localStorage, sessionStorage].map((s) => s.getItem('kurio:user:u_ana:probe')),
    ),
  ).toEqual([null, null])
  await expect.poll(async () => (await mock.connections()).map((c) => c.userId)).toEqual([null])
  // The public cache was rebuilt and the hearts are a visitor's.
  await expect(
    page.getByTestId('nft-grid').getByRole('button', { name: 'Favoritar Emerald Ape #042' }),
  ).toHaveAttribute('aria-pressed', 'false')

  await openAccountMenu(page)
  await page.getByRole('link', { name: 'Entrar', exact: true }).click()
  await fillLogin(page, 'bruno@kurio.dev')
  await expect(page).toHaveURL('/')
  await expect
    .poll(async () => (await mock.connections()).map((c) => c.userId))
    .toEqual(['u_bruno'])
  await openAccountMenu(page)
  await page.getByRole('link', { name: 'Minha conta, Bruno Lima' }).click()
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveValue('bruno@kurio.dev')
  await page.getByRole('main').getByRole('link', { name: 'Lista de interesse' }).click()
  await expect(page.getByText('Você ainda não tem favoritos')).toBeVisible()

  // Realtime still reaches the remounted tree.
  await page.getByRole('link', { name: 'Kurio, página inicial' }).click()
  await expect(
    page.getByTestId('nft-grid').getByRole('article', { name: 'Emerald Ape #042' }),
  ).toBeVisible()
  await mock.updateNft('kurio-042', { price: '7.77' })
  await expect(
    page.getByTestId('nft-grid').getByRole('article', { name: 'Emerald Ape #042' }),
  ).toContainText('7.77 ETH')
  await expect(page.locator('html')).toHaveAttribute('data-same-document', '')
})

test('[3] logout sem resposta do servidor ainda encerra a sessão local', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/perfil')
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveValue('ana@kurio.dev')
  await mock.setScenario('offline')
  await page
    .getByRole('navigation', { name: 'Minha conta' })
    .getByRole('button', { name: 'Sair' })
    .click()
  await expect(page.getByText('Você saiu deste dispositivo.')).toBeVisible()
  await mock.setScenario('default')
  await page.goto('/perfil')
  await expect(page).toHaveURL(/\/login\?redirect=%2Fperfil/)
})

test('[3] login e logout em outra aba chegam a esta', async ({ page, mock: _mock, context }) => {
  const other = await context.newPage()
  await other.goto('/login?redirect=%2Fperfil')
  await fillLogin(other, 'ana@kurio.dev')
  await expect(other.getByRole('main').getByLabel('E-mail')).toHaveValue('ana@kurio.dev')

  await expect(
    page.getByTestId('nft-grid').getByRole('button', { name: 'Favoritar Emerald Ape #042' }),
  ).toHaveAttribute('aria-pressed', 'true')
  // By link: a reload would clear the cache by itself.
  await page.getByTestId('site-footer').getByRole('link', { name: 'Lista de interesse' }).click()
  await expect(page).toHaveURL('/favoritos')
  await expect(page.getByRole('article', { name: 'Emerald Ape #042' })).toBeVisible()

  await logoutFromPage(other)
  await expect(page).toHaveURL(/\/login\?redirect=%2Ffavoritos/)
})

test('[11] login por teclado: foco no campo, preso no diálogo, Esc fecha', async ({
  page,
  mock: _mock,
}) => {
  await page.goto('/login')
  const form = dialog(page)
  await expect(form.getByLabel('E-mail')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(form.getByLabel('E-mail')).toHaveAttribute('aria-invalid', 'true')
  await expect(form.getByLabel('E-mail')).toHaveAccessibleDescription('E-mail inválido')
  await expect(form.getByLabel('Senha', { exact: true })).toHaveAccessibleDescription(
    'Informe a senha',
  )

  for (let i = 0; i < 15; i++) {
    await page.keyboard.press('Tab')
    expect(await form.evaluate((el) => el.contains(document.activeElement))).toBe(true)
  }

  const password = form.getByLabel('Senha', { exact: true })
  await password.fill(PASSWORD)
  await form.getByRole('button', { name: 'Mostrar senha' }).press('Enter')
  await expect(password).toHaveAttribute('type', 'text')
  await form.getByRole('button', { name: 'Continuar com Google' }).click()
  await expect(page.getByText('Continuar com Google: em breve')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(form).toBeHidden()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('main')).toBeFocused()
})

test('[12] login lento avisa que está enviando e ignora o segundo envio', async ({
  page,
  mock,
}) => {
  await page.goto('/login')
  await mock.setScenario('slow')
  await fillLogin(page, 'ana@kurio.dev')
  const busy = dialog(page).getByRole('button', { name: 'Entrando…' })
  await expect(busy).toHaveAttribute('aria-disabled', 'true')
  await busy.click({ force: true })
  await expect(page).toHaveURL('/')
  const state = (await mock.state()) as { sessions: unknown[] }
  expect(state.sessions).toHaveLength(1)
})
