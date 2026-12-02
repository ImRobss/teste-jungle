# NFT Marketplace (KURIO) — desafio frontend

Enunciado: `docs/CHALLENGE.md` (somente leitura) · Plano: `docs/PLANO.md` · Layout: `docs/FIGMA.md` + `docs/figma/*.png`

## Stack obrigatória (todas com uso real)

React + TypeScript strict · TanStack Router (file-based) · TanStack Query · Axios · Socket.IO client · Tailwind · shadcn/ui · MSW (+ `@mswjs/socket.io-binding`) · Playwright · Lighthouse.
Complementos: Vite, pnpm, zod, react-hook-form, big.js, sonner.

## Regras invioláveis (os hooks em `.claude/hooks` bloqueiam a maioria)

1. **Mocks só em `src/mocks/`.** Nenhum dado fictício, fixture, `msw` ou `faker` em componentes, hooks ou cliente Axios. URLs de imagem vêm da API.
2. **Eventos só pelo socket.** db mock → socket MSW → `socket.io-client` → `src/shared/realtime` → cache. A UI nunca simula evento.
3. **Isolamento por usuário.** Keys privadas vêm de `src/shared/query/keys.ts` com `userId`. O logout faz `queryClient.clear()` + `socket.disconnect()`.
4. **ETH é string decimal**; contas com `src/shared/money` (big.js). O total final é o da cotação da API.
5. **Pedido só é confirmado pela simulação.** Idempotency-Key persistida por tentativa, botão travado e recuperação após refresh/reconexão.
6. **REST só via `apiClient` (Axios) em `src/shared/api`**; socket só em `src/shared/realtime`.
7. **Testes honestos.** Nada de `.only`, `.skip`, `waitForTimeout` ou mexer no cache do Query nos E2E. Teste falhando → corrija o código. Baseline visual só se atualiza com o OK do usuário.

## Estrutura

```
src/app (providers, router, queryClient) · src/routes · src/features/<f>/{api,hooks,components}
src/shared/{api,contracts,query,realtime,money,ui} · src/mocks/{db,fixtures,handlers,socket,scenarios,devtools}
e2e/ · lighthouse/ · docs/
```

## Skills do projeto (use-as)

| Quando                                      | Skill             |
| ------------------------------------------- | ----------------- |
| Endpoint, schema, fixture, handler, cenário | `api-contract`    |
| Query/mutation/rota/estado remoto           | `query-feature`   |
| Socket, reconexão, reconciliação            | `realtime-event`  |
| Qualquer tela ou componente visual          | `ui-screen`       |
| Testes Playwright                           | `e2e-test`        |
| Antes de commit / fim de etapa              | `verify-gate`     |
| "O que falta?" / antes da entrega           | `challenge-audit` |

Antes de cada merge de etapa, peça uma revisão ao subagente `guardrail-reviewer`.

## Comandos

`pnpm dev` (com mocks) · `pnpm build` · `pnpm preview` · `pnpm typecheck` · `pnpm lint` · `pnpm test:e2e` · `pnpm lighthouse`

## Forma de trabalhar

- Uma etapa do `docs/PLANO.md` por sessão; plan mode nas etapas de arquitetura.
- Rode os testes e itere até passar antes de dizer que terminou; reporte falhas com a saída.
- Commits pequenos por etapa. Não faça push nem deploy sem pedir.
- Se um guardrail bloquear algo que pareça legítimo, explique ao usuário em vez de contornar.
