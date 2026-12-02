# Auditoria contra o enunciado

> **Depois desta auditoria (2026-12-02):** B1 (Lighthouse medido, ver `lighthouse/RESULTS.md`), B2 (evento
> antigo) e B3 (Fase 8) foram resolvidos. B4 ganhou um link de volta ao carrinho; a tentativa não pode ser
> descartada, decisão registrada no `ARCHITECTURE.md`. Clone limpo: 214 E2E na `main` anterior e 249 na versão
> final. As tabelas abaixo retratam o estado anterior.

Data: 2026-12-02. Base: árvore de trabalho sobre `main` = `origin/main` = `46e5205`.

Legenda: ✅ feito, com evidência · ⚠️ parcial · ❌ ausente · ❔ não verificado.
Origem: **M** = está na `main` publicada · **L** = só local, sem commit (Fase 8).

## Como foi verificado

| Verificação                             | Resultado                                                                                                                                                                                                                         |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm typecheck` · `lint` · `test:unit` | Passaram (11 arquivos, 54 testes unitários)                                                                                                                                                                                       |
| `pnpm test:e2e`                         | 247 passaram em 5,3 min, sem falhas. Rodou num `pnpm preview` já aberto, com `dist` de 12:55; nenhum arquivo de `src`, `e2e` ou `public` é mais novo que esse `dist`. Não inclui `@visual`                                        |
| Deploy                                  | `/`, `/nft/x`, `/carrinho`, `/login`, `/xyz` e `mockServiceWorker.js` respondem 200; mocks sobem, `nft.updated` chega à tela no Chromium                                                                                          |
| Evento antigo (script avulso)           | Reproduz o defeito B2 no build local e no deploy                                                                                                                                                                                  |
| Fidelidade                              | Comparação a olho de 5 baselines (início, detalhe, carrinho e pagamento desktop; início mobile) com `docs/figma`                                                                                                                  |
| **Não executado**                       | `pnpm test:visual`, Lighthouse, clone limpo, zoom real de 200%, leitor de tela, E2E contra o deploy, outros frames (login, cadastro, perfil, carteiras, confirmação, demais mobile). Sem esses, a leitura é só de código e testes |

A `main` foi auditada por `git diff`, não executada em separado.

## Eliminatórios (§11)

| Item                                 | Estado | Origem | Evidência                                                                                                                                                                                                            |
| ------------------------------------ | ------ | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Uso efetivo da stack                 | ⚠️     | M      | Todas em uso, **menos o Lighthouse**: há `lighthouserc.cjs` e script, mas `lighthouse/` está vazio (nenhuma auditoria entregue). Ver B1                                                                              |
| Fluxos principais não são só visuais | ✅     | M      | `e2e/checkout.spec.ts:30`, `e2e/integration.spec.ts:34`                                                                                                                                                              |
| Compra só confirma com a simulação   | ✅     | M      | Recibo só com `status === 'confirmed'` (`orders/components/order-page.tsx:91`); `checkout.spec.ts:194`, `:397`                                                                                                       |
| Sem exposição entre usuários         | ✅     | M      | `shared/query/keys.ts`, `shared/session/lifecycle.ts:65`, socket por usuário (`mocks/socket/index.ts:54`); `auth.spec.ts:171`, `integration.spec.ts:89`, `checkout.spec.ts:420`. Ressalva menor: `kurio:guest:merge` |
| Eventos não simulados na UI          | ✅     | M      | `socket.io-client` em `shared/realtime/provider.tsx:126`; busca por `__mock` fora de `src/mocks` sem ocorrências                                                                                                     |
| E2E executáveis                      | ✅     | M + L  | 247 passaram na árvore local. Clone limpo: ❔                                                                                                                                                                        |
| Deploy público                       | ⚠️     | M      | No ar, mas não contém a Fase 8 (o bundle publicado não tem `cart-merge-error`). Ver B3                                                                                                                               |

## §3 Telas e fluxos

| Requisito                                        | Estado | Origem | Evidência                                                                                            |
| ------------------------------------------------ | ------ | ------ | ---------------------------------------------------------------------------------------------------- |
| Nove telas com rota                              | ✅     | M      | `src/routes/`                                                                                        |
| URL com busca, filtros, ordenação e página       | ✅     | M      | `catalog/search.ts:50`, `:126`; `catalog.spec.ts:37`, `:83`                                          |
| Vazio, falha e respostas fora de ordem           | ✅     | M      | `catalog/api.ts:28`; `catalog.spec.ts:116`, `:129`, `:212`                                           |
| Detalhe: direto, 404, esgotado, limite           | ✅     | M      | `nft-detail.spec.ts:19`, `:45`, `:52`, `:79`                                                         |
| Favoritos persistem                              | ✅     | M      | `favorites.spec.ts:11`                                                                               |
| Carrinho: editar, refresh, merge, cupom          | ✅     | M      | `cart.spec.ts:6`, `:37`, `:70`, `:101`. Limite: refresh no meio da fila perde cliques                |
| Mudança de preço com o carrinho aberto           | ✅     | M      | `cart.spec.ts:164`                                                                                   |
| ETH em string decimal                            | ✅     | M      | `shared/money`; sem `parseFloat` em uso                                                              |
| Validação e revisão do pagamento                 | ✅     | M      | `checkout.spec.ts:137`                                                                               |
| Carteira: conectar, recusar, desconectar         | ⚠️     | M      | `checkout.spec.ts:101`. A API aceita o pedido sem conexão; só a tela trava                           |
| Recotação e nova confirmação                     | ✅     | M      | `checkout.spec.ts:294`, `:315`, `:330`, `:347`                                                       |
| Sem pedidos duplicados                           | ✅     | M      | `checkout/submit.ts:86`; `checkout.spec.ts:215`, `:236`, `:259`                                      |
| Recuperação do pedido pendente                   | ⚠️     | M      | `checkout.spec.ts:366`. Com 5xx permanente ou pedido que nunca resolve, o usuário fica preso. Ver B4 |
| Itens preservados na falha; baixa só do comprado | ✅     | M      | `checkout.spec.ts:74`, `:194`                                                                        |
| Recibo do snapshot                               | ✅     | M      | `mocks/db/index.ts` (`createOrder`)                                                                  |
| Cadastro, login, logout, expiração               | ✅     | M      | `auth.spec.ts:30`, `:96`, `:157`; `checkout.spec.ts:169`                                             |
| Perfil, avatar, senha e carteiras                | ⚠️     | M      | `account.spec.ts:12`, `:72`, `:109`, `:156`. Em aberto: envio duplo do avatar; novo 409 na carteira  |
| Senhas não ficam em claro                        | ✅     | M      | `mocks/lib/crypto.ts:16`                                                                             |
| Fora do escopo não aparenta sucesso              | ✅     | M      | `shared/lib/coming-soon.ts` e seus usos                                                              |

## §4 Integração e §5 Contratos

| Requisito                                     | Estado | Origem | Evidência                                                                                |
| --------------------------------------------- | ------ | ------ | ---------------------------------------------------------------------------------------- |
| Router, Query e Axios                         | ✅     | M      | `routes/_private.tsx:8`, `app/query-client.ts`, `shared/api/http.ts`; sem `fetch` direto |
| Contratos tipados (zod)                       | ✅     | M      | `src/shared/contracts`                                                                   |
| Cancelamento de respostas obsoletas           | ✅     | M      | `signal` nas queries de `features/*/api.ts`                                              |
| Otimista com rollback                         | ✅     | M      | `favorites/hooks.ts`; `favorites.spec.ts:37`                                             |
| Política de cache documentada                 | ✅     | M      | `ARCHITECTURE.md`, "Cache, retries e sincronização"                                      |
| Recursos REST mínimos e envelope de erro      | ✅     | M      | Tabela em `ARCHITECTURE.md`; `mock-api.spec.ts`                                          |
| Idempotência: mesma chave, conteúdo diferente | ✅     | M      | `mocks/db/index.ts:718`; `mock-api.spec.ts:148`                                          |

## §6 MSW

| Requisito                          | Estado | Origem | Evidência                                                                                     |
| ---------------------------------- | ------ | ------ | --------------------------------------------------------------------------------------------- |
| Mocks só na rede, ligados no build | ✅     | M      | `main.tsx`; nenhum `msw` ou `faker` fora de `src/mocks`                                       |
| Cenários determinísticos           | ✅     | M + L  | 22 em `mocks/scenarios/index.ts`; `cart-merge-error` é **L**                                  |
| Fixtures, dois usuários, cupons    | ✅     | M      | `mocks/fixtures/` (48 NFTs, 2 usuários, 2 cupons)                                             |
| Persistência e reset               | ⚠️     | M      | `mocks/db/index.ts:281`. Entre abas: sem eventos, escrita pode se perder, sem checar `schema` |
| Transporte do socket documentado   | ✅     | M      | `ARCHITECTURE.md`, "Transporte do tempo real"                                                 |

## §7 Tempo real

| Requisito                            | Estado | Origem | Evidência                                                 |
| ------------------------------------ | ------ | ------ | --------------------------------------------------------- |
| `nft.updated` e `order.updated`      | ✅     | M      | `shared/realtime/bindings.ts`; `realtime.spec.ts:31`      |
| Duplicatas                           | ✅     | M      | `realtime.spec.ts:64`, `checkout.spec.ts:397`             |
| Eventos antigos                      | ⚠️     | M      | Não regridem o preço, mas podem gerar aviso falso. Ver B2 |
| Reconciliação na reconexão           | ✅     | M      | `catalog.spec.ts:160`, `checkout.spec.ts:366`             |
| Descarte da sessão anterior, cleanup | ✅     | M      | `provider.tsx:116`, `:143`                                |
| Cenário de 4 passos                  | ✅     | M      | `cart.spec.ts:201`, `checkout.spec.ts:294`                |

## §8 UI, responsividade e acessibilidade

| Requisito                                 | Estado | Origem | Evidência                                                                                                                                                                                                                                                                                                                                   |
| ----------------------------------------- | ------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Fidelidade (5 telas comparadas)           | ⚠️     | M      | Composição, cores e tipografia seguem o Figma. Diferenças fora da tabela de desvios: "Mercado" não fica ativo no detalhe, carrinho e pagamento; quebra do título do hero; texto da descrição do detalhe mais curto; edição inicial 1/10 (Figma: 1/50); avaliações 46 (Figma: 19). No hero mobile faltam a segunda imagem e a forma de fundo |
| Demais telas contra o Figma               | ❔     | M      | Não comparadas                                                                                                                                                                                                                                                                                                                              |
| 390 / 768 / 1440 sem overflow             | ✅     | M      | `smoke.spec.ts:52`, `checkout.spec.ts:452`, `account.spec.ts:277`                                                                                                                                                                                                                                                                           |
| Zoom de 200%                              | ❔     | —      | Só a largura equivalente (720px) é testada                                                                                                                                                                                                                                                                                                  |
| Skeletons e movimento reduzido            | ✅     | M      | `index.css:216`; `smoke.spec.ts:76`, `:85`; `catalog.spec.ts:199`                                                                                                                                                                                                                                                                           |
| Teclado, foco, diálogos, erros associados | ✅     | M      | `catalog.spec.ts:175`, `auth.spec.ts:259`, `checkout.spec.ts:137`; `shared/ui/form-field.tsx`                                                                                                                                                                                                                                               |
| axe nas telas principais                  | ✅     | **L**  | `a11y.spec.ts`; as correções em `catalog-section.tsx`, `favoritos.tsx` e `provider.tsx` também são **L**                                                                                                                                                                                                                                    |
| Feedback não cobre a interface            | ⚠️     | M      | Toast cobre o link do carrinho no mobile (de `docs/PENDENCIAS.md`, não reproduzido)                                                                                                                                                                                                                                                         |
| Assets locais, substituições documentadas | ✅     | M      | `public/assets`, `public/fonts`. Os 4 PNGs **L** (~1,7 MB) não são referenciados no código                                                                                                                                                                                                                                                  |

## §9 Os 12 testes

Todos rodam em Chromium desktop e mobile, salvo os marcados `@desktop` ou `@mobile`.

| #   | Estado | Origem | Onde                                                                                  |
| --- | ------ | ------ | ------------------------------------------------------------------------------------- |
| 1   | ✅     | M      | `catalog.spec.ts`                                                                     |
| 2   | ✅     | M      | `nft-detail.spec.ts`                                                                  |
| 3   | ✅     | M + L  | `auth.spec.ts`, `favorites.spec.ts`; relógio em `time.spec.ts` (L)                    |
| 4   | ✅     | M      | `favorites.spec.ts`                                                                   |
| 5   | ✅     | M + L  | `cart.spec.ts`; reenvio do merge e fila em `integration.spec.ts` (L)                  |
| 6   | ✅     | M      | `checkout.spec.ts:30`                                                                 |
| 7   | ✅     | M      | `checkout.spec.ts:194`, `:215`, `:236`                                                |
| 8   | ✅     | M + L  | `account.spec.ts` (prova da versão reforçada em L)                                    |
| 9   | ✅     | M + L  | `checkout.spec.ts`, `cart.spec.ts`; cotação vencida em `time.spec.ts` (L)             |
| 10  | ⚠️     | M      | `realtime.spec.ts`, `checkout.spec.ts`. Falta evento antigo como primeiro evento (B2) |
| 11  | ✅     | M + L  | `[11]` em vários arquivos; axe em L                                                   |
| 12  | ✅     | M      | `[12]` em catálogo, detalhe, carrinho, pagamento e conta                              |

| Outros                       | Estado | Origem | Evidência                                                                                         |
| ---------------------------- | ------ | ------ | ------------------------------------------------------------------------------------------------- |
| Regressão visual das 4 telas | ⚠️     | **L**  | 8 baselines e `visual.spec.ts` existem, sem commit; execução ❔. Fora do `pnpm test:e2e` (Docker) |
| Isolamento, sem atalhos      | ✅     | M      | `e2e/fixtures.ts`; busca por `.only`, `.skip`, `waitForTimeout` e `setQueryData` sem ocorrências  |
| Controle do relógio          | ✅     | **L**  | `time.spec.ts`                                                                                    |
| Relatório HTML e traces      | ✅     | M      | `playwright.config.ts`                                                                            |

## §10 Lighthouse

| Requisito                               | Estado | Origem | Evidência                                                         |
| --------------------------------------- | ------ | ------ | ----------------------------------------------------------------- |
| Configuração versionada                 | ⚠️     | M      | `lighthouserc.cjs`: um preset por execução; sem matriz 2×2 pronta |
| 3 medições, medianas, HTML/JSON         | ❌     | —      | `lighthouse/` vazio; não há script de medianas                    |
| LCP, CLS, TBT, ambiente, justificativas | ❌     | —      | Nada registrado                                                   |
| Metas atingidas                         | ❔     | —      | Nunca medido                                                      |

## §12 Entrega

| Requisito                      | Estado | Origem | Evidência                                                                                    |
| ------------------------------ | ------ | ------ | -------------------------------------------------------------------------------------------- |
| README                         | ✅     | M + L  | Setup, env, credenciais, cenários, comandos. Faltam passos por fluxo de falha além da tabela |
| `ARCHITECTURE.md`              | ⚠️     | M + L  | "Limitações conhecidas" e "Decisões" estão vazias; limitações são pedidas no enunciado       |
| Comandos obrigatórios          | ✅     | M      | `package.json`; `test:visual` é **L**                                                        |
| Deploy corresponde à entrega   | ⚠️     | M      | Corresponde à `main` pelo que se viu, não à árvore local. Commit exato do deploy: ❔         |
| Tempo real e refresh no deploy | ✅     | M      | Verificados `nft.updated` e rotas diretas. Compra completa no deploy: ❔                     |
| Clone limpo                    | ❔     | —      | Não executado nesta auditoria                                                                |

## Bloqueadores

1. **B1. Lighthouse sem resultado.** Seção 10 inteira sem entrega; toca também o eliminatório "uso efetivo da stack".
2. **B2. Evento antigo gera aviso falso.** Se o primeiro evento de um NFT é antigo, `event-guard.ts` o aceita: a versão
   vinda do REST nunca é informada (`observe()` só é usado no teste unitário). `applyNftUpdated` protege o cache, mas
   anuncia antes de checar a versão. Reproduzido: "O preço de Emerald Ape #042 mudou de 1.19 ETH para 0.01 ETH", com a
   tela em 1.19. Por leitura do código, com o item no carrinho também apareceria um toast. Os testes `[10]` e `[9]` só enviam
   o evento antigo depois de um novo, por isso passam.
3. **B3. Fase 8 sem commit nem deploy.** Regressão visual, axe e testes de relógio não estão na entrega publicada.
4. **B4. Compra presa.** `checkout-page.tsx:42`: com 5xx permanente só resta "Verificar pedido"; pedido que nunca resolve
   redireciona `/pagamento` para sempre. Por leitura, não reproduzido.

## Próximos passos (pontos por esforço)

| #   | Ação                                                                       | Critério (pontos)    | Esforço |
| --- | -------------------------------------------------------------------------- | -------------------- | ------- |
| 1   | Commit da Fase 8 (decidir sobre os 4 PNGs sem uso) e publicação            | Testes 10, Entrega   | Baixo   |
| 2   | Corrigir B2 e testar evento antigo como primeiro evento                    | Tempo real 10        | Baixo   |
| 3   | Saída para B4                                                              | Fluxos 20            | Médio   |
| 4   | Lighthouse 2×2 com medianas e relatório; corrigir o que ficar abaixo       | Performance 5 (e B1) | Médio   |
| 5   | "Mercado" ativo, quebra do hero, edição inicial, hero mobile; ou registrar | Fidelidade 20        | Baixo   |
| 6   | Comparar as telas ainda não vistas com o Figma                             | Fidelidade 20        | Médio   |
| 7   | Conexão exigida no `POST /orders`; avatar duplo; 409 da carteira           | Fluxos 20            | Baixo   |
| 8   | Preencher limitações e decisões no `ARCHITECTURE.md`                       | Documentação 5       | Baixo   |
| 9   | Toast no mobile e zoom real de 200%                                        | Acessibilidade 5     | Baixo   |
| 10  | Mock entre abas; `kurio:guest:merge`                                       | Mocking 10           | Médio   |
| 11  | Clone limpo e E2E contra o deploy                                          | Entrega              | Baixo   |
