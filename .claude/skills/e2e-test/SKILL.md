---
name: e2e-test
description: Use ao escrever, corrigir ou depurar testes Playwright (E2E, regressão visual, acessibilidade). Define fixtures de estado isolado, controle de cenário/relógio/socket via mock e as regras que impedem testes falsos ou instáveis.
---

# Testes E2E com Playwright

## Princípio

O teste observa a **interface** e o **resultado das operações**. REST passa pelos handlers MSW e tempo real passa pelo socket.io-client. Nunca toque no cache do React Query nem em estado interno (o hook `guard-code` bloqueia).

## Fixture base (`e2e/fixtures.ts`)

```ts
export const test = base.extend<{ mock: MockControl }>({
  mock: async ({ page }, use) => {
    await page.addInitScript(() => localStorage.clear())
    await page.goto('/?scenario=default')
    await page.evaluate(() => window.__mock.reset('default'))
    await use(createMockControl(page)) // wrappers tipados de window.__mock
  },
})
```

- Cada teste começa de um estado isolado: reset do db mock + storage limpo.
- Cenário por teste: `mock.setScenario('slow' | 'offline' | 'coupon-expired' | ...)`.
- Login helper: `mock.loginAs('alice')` pela **UI** no teste de auth; nos demais pode ser via API do mock (cria a sessão no db + token no storage).

## Tempo, latência e eventos

- `page.clock.install()` nos cenários com expiração de sessão, cotação vencida ou timeout.
- Latência controlada pelo mock (`mock.setLatency(ms)` ou cenário). Nada de `waitForTimeout`.
- Eventos: `mock.updateNft(id, { price: '1.50' })`, `mock.emitDuplicate()`, `mock.dropConnection()`.
- Esperas sempre por asserção: `await expect(locator).toHaveText(...)`.

## Seletores

`getByRole`, `getByLabel`, `getByText` (o que o usuário vê). `data-testid` só quando não houver alternativa semântica.

## Cobertura exigida (CHALLENGE §9)

Mapeie cada teste ao número do item (1–12) no título: `test('[6] compra completa do catálogo ao recibo', ...)`. Cada um cobre o caminho feliz + pelo menos uma falha.

## Regressão visual

- Telas: início, detalhe, carrinho, pagamento × projetos desktop e mobile.
- Antes do snapshot: `await page.evaluate(() => document.fonts.ready)`, cenário `default` e animações desligadas (`animations: 'disabled'`, `reducedMotion: 'reduce'`).
- Baselines geradas **no Docker oficial do Playwright** (mesmo SO do CI). Atualizar baseline exige confirmação do usuário (o hook `guard-bash` pergunta).

## Acessibilidade

`@axe-core/playwright` nas telas principais: `expect(results.violations).toEqual([])`, ou cada exceção documentada.

## Config (`playwright.config.ts`)

Projetos `chromium-desktop` (1440×900) e `chromium-mobile` (390×844), `trace: 'retain-on-failure'`, `reporter: [['html'], ['list']]`, `webServer` rodando `pnpm build && pnpm preview` com `VITE_ENABLE_MOCKS=true`.

## Proibido

`.only`, `.skip`, `.fixme`, `waitForTimeout`, mexer em `__queryClient`/`setQueryData`, afrouxar asserção para o teste passar. Se o teste falha, **corrija o código** ou explique ao usuário.

## Checklist

- [ ] Estado isolado; cenário explícito
- [ ] Asserções na UI; nenhuma espera fixa
- [ ] Item do §9 no título; caminho feliz + falha
- [ ] Roda nos dois projetos (desktop e mobile)
