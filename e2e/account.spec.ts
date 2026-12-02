import type { Page } from '@playwright/test'

import { expect, test } from './fixtures'

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

const save = (page: Page) => page.getByRole('button', { name: 'Salvar', exact: true })

test('[8] perfil: valida, mostra conflito da API e persiste após refresh', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/perfil')
  const name = page.getByLabel('Nome de exibição')
  await expect(name).toHaveValue('Ana Colecionadora')
  await expect(page.getByLabel('Nome ENS')).toHaveValue('ana-kurio')

  await name.fill('A')
  await page.getByRole('main').getByLabel('E-mail').fill('ana@')
  await page.getByLabel('Nome ENS').fill('a!')
  await save(page).click()
  await expect(name).toHaveAccessibleDescription('Informe o nome de exibição')
  await expect(name).toBeFocused()
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveAccessibleDescription(
    'E-mail inválido',
  )
  await expect(page.getByLabel('Nome ENS')).toHaveAccessibleDescription(/Use pelo menos 3 letras/)

  await name.fill('Ana Nova')
  await page.getByRole('main').getByLabel('E-mail').fill('bruno@kurio.dev')
  await page.getByLabel('Nome ENS').fill('ana-nova')
  await save(page).click()
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveAccessibleDescription(
    'Este e-mail já está cadastrado',
  )

  await page.getByRole('main').getByLabel('E-mail').fill('ana.nova@kurio.dev')
  await page.getByLabel('Apelido da carteira').fill('Cofre novo')
  await save(page).click()
  await expect(page.getByText('Perfil atualizado.')).toBeVisible()
  await page.reload()
  await expect(name).toHaveValue('Ana Nova')
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveValue('ana.nova@kurio.dev')
  await expect(page.getByLabel('Nome ENS')).toHaveValue('ana-nova')
  await expect(page.getByLabel('Apelido da carteira')).toHaveValue('Cofre novo')
  await save(page).click()
  await expect(page.getByText('Nenhuma alteração para salvar.')).toBeVisible()
})

test('[8] perfil: falha ao salvar mantém o que foi digitado e permite tentar de novo', async ({
  page,
  mock,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/perfil')
  const name = page.getByLabel('Nome de exibição')
  await name.fill('Ana Nova')
  await mock.setScenario('offline')
  await save(page).click()
  await expect(page.locator('form').getByRole('alert')).toContainText('Sem conexão')
  await expect(name).toHaveValue('Ana Nova')
  await mock.setScenario('default')
  await save(page).click()
  await expect(page.getByText('Perfil atualizado.')).toBeVisible()
  await expect(page.locator('form').getByRole('alert')).toBeHidden()
})

test('[8] avatar: recusa arquivo inválido, troca, persiste e remove', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/perfil')
  const input = page.getByLabel('Arquivo do avatar')
  const avatar = page.getByRole('img', { name: 'Seu avatar' })

  await input.setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('oi') })
  const group = page.getByRole('group', { name: 'Avatar' })
  await expect(group.getByRole('alert')).toHaveText('Envie uma imagem PNG, JPEG ou WebP')
  await input.setInputFiles({
    name: 'grande.png',
    mimeType: 'image/png',
    buffer: Buffer.alloc(1_000_100),
  })
  await expect(group.getByRole('alert')).toHaveText('A imagem pode ter no máximo 1 MB')

  await mock.setScenario('server-error')
  await input.setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG })
  await expect(group.getByRole('alert')).toContainText('Não foi possível salvar o avatar')
  await expect(avatar).toBeHidden()
  await mock.setScenario('default')

  const chooser = page.waitForEvent('filechooser')
  await group.getByRole('button', { name: 'Alterar avatar' }).click()
  await (await chooser).setFiles({ name: 'a.png', mimeType: 'image/png', buffer: PNG })
  await expect(page.getByText('Avatar atualizado.')).toBeVisible()
  await expect(group.getByRole('alert')).toBeHidden()
  await page.reload()
  await expect(avatar).toHaveAttribute('src', /^data:image\/png;base64,/)

  await group.getByRole('button', { name: 'Remover avatar' }).click()
  await expect(page.getByText('Avatar removido.')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveValue('ana@kurio.dev')
  await expect(avatar).toBeHidden()
})

test('[8] senha: valida, recusa a atual errada e a nova passa a valer', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/perfil')
  const current = page.getByLabel('Senha atual', { exact: true })
  const next = page.getByLabel('Nova senha', { exact: true })
  const confirm = page.getByLabel('Confirmar nova senha', { exact: true })

  await next.fill('curta')
  await confirm.fill('outra')
  await save(page).click()
  await expect(current).toHaveAccessibleDescription('Informe a senha atual')
  await expect(next).toHaveAccessibleDescription('A senha precisa ter pelo menos 8 caracteres')
  await expect(confirm).toHaveAccessibleDescription('As senhas não são iguais')

  await current.fill('errada123')
  await next.fill('NovaSenha123')
  await confirm.fill('NovaSenha123')
  await save(page).click()
  await expect(current).toHaveAccessibleDescription('Senha atual incorreta')

  await current.fill('Kurio2026!')
  await save(page).click()
  await expect(page.getByText('Senha alterada.')).toBeVisible()
  await expect(current).toHaveValue('')
  await expect(next).toHaveValue('')

  await page
    .getByRole('navigation', { name: 'Minha conta' })
    .getByRole('button', { name: 'Sair' })
    .click()
  await expect(page).toHaveURL('/')
  await page.goto('/login?redirect=%2Fperfil')
  const form = page.getByRole('dialog')
  await form.getByLabel('E-mail').fill('ana@kurio.dev')
  await form.getByLabel('Senha', { exact: true }).fill('Kurio2026!')
  await form.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(form.getByRole('alert')).toHaveText('E-mail ou senha incorretos.')
  await form.getByLabel('Senha', { exact: true }).fill('NovaSenha123')
  await form.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL('/perfil')
})

async function choose(page: Page, label: string, option: string) {
  await page.getByRole('combobox', { name: label }).click()
  await page.getByRole('option', { name: option }).click()
}

test('[8] carteiras: cadastra principal e secundária com validação', async ({ page, mock }) => {
  await mock.loginAs('bruno@kurio.dev')
  await page.goto('/carteiras')
  const primary = page.getByRole('form', { name: 'Carteira principal' })
  await page.getByRole('button', { name: 'Adicionar carteira principal' }).click()
  await expect(primary.getByLabel('Nome de exibição')).toBeFocused()
  await expect(page.getByLabel('Igual à carteira principal')).toBeDisabled()

  await primary.getByLabel('Endereço da carteira').fill('0x123')
  await primary.getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(primary.getByLabel('Nome de exibição')).toHaveAccessibleDescription(
    'Informe o nome de exibição',
  )
  await expect(primary.getByLabel('Endereço da carteira')).toHaveAccessibleDescription(
    /0x seguido de 40/,
  )
  await expect(primary.getByRole('combobox', { name: 'Rede' })).toHaveAccessibleDescription(
    'Selecione uma rede',
  )
  await expect(
    primary.getByRole('combobox', { name: 'Tipo de carteira' }),
  ).toHaveAccessibleDescription('Selecione uma carteira')

  await primary.getByLabel('Nome de exibição').fill('Bruno Lima')
  await primary.getByLabel('Apelido da carteira').fill('Carteira do Bruno')
  await choose(page, 'Rede', 'Polygon')
  await primary.getByLabel('Nome do perfil').fill('bruno.nft')
  await primary.getByLabel('Endereço da carteira').fill(`0x${'b'.repeat(40)}`)
  await choose(page, 'Tipo de carteira', 'Coinbase Wallet')
  await primary.getByLabel('Código de indicação').fill('KURIO-BRUNO')
  await primary.getByLabel('E-mail').fill('bruno@kurio.dev')
  await primary.getByLabel('Nome ENS').fill('bruno-nft')
  await primary.getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(page.getByText('Carteira principal salva.')).toBeVisible()

  await page.getByLabel('Igual à carteira principal').check()
  const secondary = page.getByRole('form', { name: 'Carteira secundária' })
  await expect(secondary.getByLabel('Apelido da carteira')).toHaveValue('Carteira do Bruno')
  await expect(secondary.getByRole('combobox', { name: 'Rede' })).toHaveText('Polygon')
  await secondary.getByLabel('Apelido da carteira').fill('Reserva')
  await secondary.getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(page.getByText('Carteira secundária salva.')).toBeVisible()
  await expect(secondary).toBeHidden()

  await page.reload()
  await expect(primary.getByLabel('Apelido da carteira')).toHaveValue('Carteira do Bruno')
  await expect(primary.getByRole('combobox', { name: 'Rede' })).toHaveText('Polygon')
  await expect(page.getByText('Reserva · Coinbase Wallet · Polygon · 0xbbbb…bbbb')).toBeVisible()
})

test('[8] carteiras: edita e se recupera de falha', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/carteiras')
  const primary = page.getByRole('form', { name: 'Carteira principal' })
  const nickname = primary.getByLabel('Apelido da carteira')
  await expect(nickname).toHaveValue('Cofre da Ana')
  await nickname.fill('Cofre editado')
  await choose(page, 'Rede', 'Solana')

  await mock.setScenario('forbidden')
  await primary.getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(primary.getByRole('alert')).toContainText('não tem permissão')
  await expect(nickname).toHaveValue('Cofre editado')

  await mock.setScenario('default')
  await primary.getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(page.getByText('Carteira principal salva.')).toBeVisible()
  await expect(page.getByText('Carteira principal salva.')).toHaveCount(0, { timeout: 10_000 })
  // A second edit uses the new version: an outdated one would be a conflict.
  await nickname.fill('Cofre final')
  await primary.getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(page.getByText('Carteira principal salva.')).toBeVisible()
  await expect(primary.getByRole('alert')).toHaveCount(0)
  await page.reload()
  await expect(nickname).toHaveValue('Cofre final')
  await expect(primary.getByRole('combobox', { name: 'Rede' })).toHaveText('Solana')
})

test('[8] carteira alterada em outra aba: conflito, e o reenvio usa a versão atual', async ({
  page,
  mock,
  context,
}) => {
  await mock.loginAs('ana@kurio.dev')
  await page.goto('/carteiras')
  const form = (p: Page) => p.getByRole('form', { name: 'Carteira principal' })
  await expect(form(page).getByLabel('Apelido da carteira')).toHaveValue('Cofre da Ana')

  const other = await context.newPage()
  await other.goto('/carteiras')
  await form(other).getByLabel('Apelido da carteira').fill('Da outra aba')
  await form(other).getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(other.getByText('Carteira principal salva.')).toBeVisible()

  await form(page).getByLabel('Nome do perfil').fill('perfil.novo')
  await form(page).getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(form(page).getByRole('alert')).toContainText('alterada em outra sessão')
  // The list was refetched: untouched fields follow the API, the edited one is kept.
  await expect(form(page).getByLabel('Apelido da carteira')).toHaveValue('Da outra aba')
  await expect(form(page).getByLabel('Nome do perfil')).toHaveValue('perfil.novo')
  await form(page).getByRole('button', { name: 'Salvar carteira' }).click()
  await expect(page.getByText('Carteira principal salva.')).toBeVisible()
})

test('[12] perfil e carteiras: skeleton, falha e nova tentativa', async ({ page, mock }) => {
  await mock.loginAs('ana@kurio.dev')
  await mock.setScenario('slow')
  await page.goto('/perfil')
  await expect(page.getByRole('status').filter({ hasText: 'Carregando perfil…' })).toBeVisible()
  await expect(page.getByRole('main').getByLabel('E-mail')).toHaveValue('ana@kurio.dev')

  // Only the API fails from here on; the session is already known.
  await mock.setScenario('server-error')
  await page.getByRole('link', { name: 'Carteiras', exact: true }).first().click()
  await expect(page.getByText('Não foi possível carregar suas carteiras')).toBeVisible()
  await mock.setScenario('default')
  await page.getByRole('main').getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(page.getByLabel('Apelido da carteira')).toHaveValue('Cofre da Ana')
})

// Account screens have no mobile frame: they must not overflow at any width.
for (const width of [390, 720, 768, 1440]) {
  test(`[8] conta e acesso sem overflow em ${width}px @desktop`, async ({ page, mock }) => {
    await page.setViewportSize({ width, height: 900 })
    const overflow = () =>
      page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    for (const path of ['/login', '/cadastro']) {
      await page.goto(path)
      await expect(page.getByRole('dialog')).toBeVisible()
      expect(await overflow(), path).toBeLessThanOrEqual(0)
    }
    await mock.loginAs('ana@kurio.dev')
    for (const path of ['/perfil', '/carteiras']) {
      await page.goto(path)
      await expect(page.getByLabel('Apelido da carteira')).toBeVisible()
      expect(await overflow(), path).toBeLessThanOrEqual(0)
    }
  })
}
