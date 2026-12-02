# Kurio · Marketplace de NFTs

Desafio frontend (enunciado em [`docs/CHALLENGE.md`](docs/CHALLENGE.md), plano em
[`docs/PLANO.md`](docs/PLANO.md)). Contratos, mocks, tempo real e desvios do Figma em
[`ARCHITECTURE.md`](ARCHITECTURE.md).

**Aplicação publicada:** https://teste-jungle-gilt.vercel.app

> Fases 0–10 entregues: fundação, design system, contratos, mocks, tempo real, catálogo, sessão,
> carrinho, compra, perfil, carteiras e testes.

## Requisitos

- Node 22+ (testado no 24)
- pnpm via Corepack: `corepack enable` (a versão vem do campo `packageManager`)

## Setup

```bash
pnpm install
cp .env.example .env.local   # opcional; os defaults já funcionam
pnpm exec playwright install chromium
pnpm dev                     # http://localhost:5173 (com mocks)
```

### Variáveis de ambiente

| Variável              | Default                     | Uso                                                             |
| --------------------- | --------------------------- | --------------------------------------------------------------- |
| `VITE_API_URL`        | `/api`                      | Base URL do `apiClient` (interceptada pelo MSW)                 |
| `VITE_API_TIMEOUT_MS` | `15000`                     | Timeout do `apiClient` em ms                                    |
| `VITE_SOCKET_URL`     | `wss://realtime.kurio.mock` | Endpoint do Socket.IO (interceptado pelo MSW)                   |
| `VITE_ENABLE_MOCKS`   | ligado                      | MSW no browser, inclusive no build de produção. `false` desliga |

## Credenciais fictícias

| Usuário           | E-mail            | Senha        | Observação                                 |
| ----------------- | ----------------- | ------------ | ------------------------------------------ |
| Ana Colecionadora | `ana@kurio.dev`   | `Kurio2026!` | Carteira principal MetaMask, 2 favoritos   |
| Bruno Lima        | `bruno@kurio.dev` | `Kurio2026!` | Sem carteiras (bom para testar o cadastro) |

Cupons: `KURIO10` (10% de desconto, válido), `LANCAMENTO5` (expirado). Qualquer outro código
é inválido. As senhas são guardadas só como hash SHA-256 com salt.

## Mocks: cenários e reset

O MSW simula a API REST e o Socket.IO no browser, com estado persistido em `localStorage`.

- **Escolher cenário**: `?scenario=<nome>` na URL (fica salvo), o painel de mocks (botão com
  frasco no canto inferior esquerdo) ou `window.__mock.setScenario('<nome>')` no console.
- **Resetar**: botão "Resetar banco" do painel ou `await window.__mock.reset()` (restaura
  catálogo, usuários, carrinhos, pedidos e sessões).
- **Esconder o painel**: `?devtools=0` (volta com `?devtools=1`).

| Cenário                  | O que acontece                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| `default`                | Respostas rápidas (80–350 ms, seed fixa), pagamento confirmado em ~2,5 s                     |
| `empty`                  | Catálogo sem resultados                                                                      |
| `slow`                   | Latência fixa de 2,5 s (skeletons)                                                           |
| `variable-latency`       | 200 ms a 3 s, sequência determinística                                                       |
| `out-of-order`           | Catálogo: requisições pares lentas, ímpares rápidas (respostas fora de ordem)                |
| `offline`                | Toda requisição REST falha na rede                                                           |
| `catalog-error`          | `GET /nfts` falha 2× com 503 e depois funciona (retry)                                       |
| `request-timeout`        | A 1ª chamada ao catálogo e a 1ª ao detalhe nunca respondem (timeout); as seguintes funcionam |
| `server-error`           | 503 em todas as rotas                                                                        |
| `detail-not-found`       | `GET /nfts/:id` sempre 404                                                                   |
| `favorites-fail`         | Favoritar/desfavoritar retorna 503 (rollback do update otimista)                             |
| `session-expired`        | Expira as sessões ativas ao ativar (401 `SESSION_EXPIRED`); o refresh não repete             |
| `unauthorized`           | 401 nas rotas privadas                                                                       |
| `forbidden`              | 403 nas rotas privadas                                                                       |
| `register-conflict`      | Cadastro retorna 409 `EMAIL_TAKEN` (cadastrar um e-mail existente também gera)               |
| `cart-merge-error`       | O merge do carrinho no login retorna 503; os itens ficam no dispositivo                      |
| `wallet-rejected`        | A 1ª conexão de carteira é recusada (409 `WALLET_REJECTED`); a seguinte conecta              |
| `checkout-price-changed` | Ao confirmar, o preço do 1º item sobe 10% (`nft.updated`) e o pedido volta 409               |
| `checkout-sold-out`      | Ao confirmar, a edição do 1º item esgota (`nft.updated`) e o pedido volta 409                |
| `order-timeout`          | 1ª tentativa cria o pedido e nunca responde (timeout); reenvio com a mesma chave o recupera  |
| `payment-rejected`       | O pedido termina recusado                                                                    |
| `payment-pending`        | O pedido fica pendente até `window.__mock.settleOrder(id, 'confirm' \| 'reject')`            |

Outros controles (`window.__mock`): `updateNft(id, { price, editions })` (emite
`nft.updated`), `emitDuplicate()`, `emitStale(id)`, `dropConnection()` / `restoreConnection()`,
`setOrderOutcome('confirm' | 'reject' | 'hang')`, `expireSessions()`, `login(email)`.

## Comandos

| Comando                        | O que faz                                                                                                        |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                     | Servidor de desenvolvimento com mocks                                                                            |
| `pnpm build`                   | Gera as rotas, checa tipos e faz o build de produção (com mocks)                                                 |
| `pnpm preview`                 | Serve o build em http://localhost:4173                                                                           |
| `pnpm typecheck`               | `tsc` em modo strict                                                                                             |
| `pnpm lint`                    | ESLint (typescript-eslint strict, jsx-a11y, TanStack Query/Router)                                               |
| `pnpm format` / `format:check` | Prettier (com ordenação de classes Tailwind)                                                                     |
| `pnpm test:unit`               | Vitest (dinheiro, query keys, timeout, dedupe/versão de eventos)                                                 |
| `pnpm test:e2e`                | Playwright contra `build + preview`, Chromium desktop (1440) e mobile (390)                                      |
| `pnpm test:visual`             | Regressão visual no container oficial do Playwright (precisa do Docker); `--update-snapshots` refaz as baselines |
| `pnpm lighthouse`              | Build + Lighthouse (mobile e desktop, 3 medições); medianas em `lighthouse/RESULTS.md`                           |

A regressão visual compara início, detalhe, carrinho e pagamento (desktop e mobile) com
`e2e/__screenshots__`. Ela só roda no container, porque cada sistema desenha o texto de um jeito;
`pnpm test:e2e` não a inclui. O Playwright reaproveita um `pnpm preview` já aberto na porta 4173:
refaça o `pnpm build` antes.

Para rodar o E2E contra um deploy: `E2E_BASE_URL=https://… pnpm test:e2e`.
O relatório HTML fica em `playwright-report/` e os traces dos testes que falharam, em `test-results/`.

## Deploy

Vercel, com `vercel.json` fazendo o rewrite SPA (qualquer rota → `index.html`, exceto
`/assets`, `/fonts` e `mockServiceWorker.js`), o que permite refresh em rotas profundas.
O build publicado inclui os mocks e o tempo real simulado.

Ao atualizar o MSW, regenere o worker: `pnpm exec msw init public`.
