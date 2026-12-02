# Desafio Frontend — NFT Marketplace: requisitos e plano

Fonte: [CHALLENGE.md](CHALLENGE.md) (README de `junglegaming/frontend-challenge`) + layout no Figma (tokens em [FIGMA.md](FIGMA.md)).

---

### Guardrails já configurados (`.claude/`)

- **`CLAUDE.md`**: stack, regras invioláveis, estrutura e qual skill usar em cada caso
- **Skills**: `api-contract`, `query-feature`, `realtime-event`, `ui-screen`, `e2e-test`, `verify-gate`, `challenge-audit`
- **Subagente** `guardrail-reviewer`: revisa o diff contra as regras antes de cada merge
- **Hooks**:
  - `guard-code`: bloqueia edições que violam os eliminatórios (mock fora de `src/mocks`, `fetch`, socket fora de `shared/realtime`, `parseFloat` em preço, queryKey privada sem `userId`, `window.__mock` na UI, `.only/.skip/waitForTimeout` nos E2E)
  - `guard-bash`: bloqueia push forçado, `reset --hard`, `--no-verify` e `rm -rf` de pastas do projeto; pede confirmação para push, deploy de produção, mudança de dependências e atualização de baseline visual
  - `verify-on-stop`: ao fim de cada turno com código alterado, roda typecheck + lint e obriga a corrigir
- **Permissões**: libera os comandos do dia a dia (`pnpm dev/build/test…`, git local) e trava a edição de `docs/CHALLENGE.md`, `docs/figma/`, baselines e dos próprios hooks/settings

---

## 1. Itens eliminatórios (checar antes de qualquer outra coisa)

- [ ] Todas as libs da stack usadas **de verdade**: React, TS, TanStack Router, TanStack Query, Axios, Socket.IO client, Tailwind, shadcn/ui, MSW, Playwright, Lighthouse
- [ ] Fluxos principais funcionando de ponta a ponta, não só a tela
- [ ] Compra só é confirmada quando a simulação (MSW) responde `confirmed`
- [ ] Nenhum dado de um usuário aparece para outro (cache, socket, localStorage)
- [ ] Eventos chegam pelo `socket.io-client` via MSW, **nunca** por setter, callback ou cache direto na UI
- [ ] Testes E2E executáveis (`pnpm test:e2e` passando a partir de um checkout limpo)
- [ ] Deploy público com mocks e tempo real funcionando, e refresh funcionando em qualquer rota

---

## 2. Requisitos mínimos

### 2.1 Telas (desktop + mobile)

| Tela        | Obrigatório                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Início      | destaques, catálogo, busca, filtros combináveis, ordenação, paginação, link para o detalhe                                     |
| Detalhe NFT | galeria, infos, seleção de edição, quantidade (com limite), favoritar, adicionar ao carrinho/comprar; 404; edição indisponível |
| Carrinho    | alterar quantidade, remover, cupom (aplicar/remover/inválido/expirado), resumo (subtotal, desconto, taxa de rede, total)       |
| Pagamento   | dados do colecionador, carteira cadastrada + rede, conectar/recusar/desconectar (simulado), revisão, envio                     |
| Confirmação | status, tx hash (simulado), itens, taxas, total, todos vindos do **snapshot** do pedido                                        |
| Login       | validação, erro da API, redirect de volta (`?redirect=`)                                                                       |
| Cadastro    | validação, conflito (e-mail já existe → 409)                                                                                   |
| Perfil      | editar dados, avatar, trocar senha (mobile sem frame: adaptar)                                                                 |
| Carteiras   | cadastrar/editar principal e secundária (mobile sem frame: adaptar)                                                            |
| 404         | rota inexistente                                                                                                               |

Fora do escopo: páginas editoriais, suporte, atividade, ofertas e downloads. Links para essas páginas não podem fingir que funcionam (usar desabilitado, toast "em breve" ou link externo coerente).

### 2.2 Catálogo

- Busca, filtros, ordenação e página ficam no **search params** da URL (validados com zod no Router) e sobrevivem a refresh e back/forward
- Trocar filtro volta para `page=1`
- queryKey inclui todos os params; `signal` do Query repassado ao Axios para cancelar a requisição anterior; `placeholderData: keepPreviousData`
- Estados de vazio, erro com botão de retry, e respostas fora de ordem (resolvidas pelo cancelamento + queryKey)

### 2.3 Carrinho

- Respeita disponibilidade por NFT **e** por edição
- Persiste após refresh. Visitante usa carrinho local; ao logar, **merge** com o carrinho do servidor
- Cupom: válido, inválido e expirado
- Totais **sempre vindos da cotação da API** (o cliente não calcula o total final)
- ETH trafega como **string decimal**; contas e formatação com `big.js` / `decimal.js` (nada de `number`)
- `nft.updated` com o carrinho aberto → aviso acessível (aria-live) e recálculo da cotação

### 2.4 Checkout / pedido

- Validação dos campos do layout e etapa de revisão
- Antes de confirmar: **re-cotação** (preço, disponibilidade, cupom, taxas). Se algo mudou, mostra o diff e exige nova confirmação
- **Idempotency-Key** gerada por tentativa e persistida (sessionStorage/localStorage) até virar estado terminal
  - mesma chave + mesmo payload → devolve o mesmo pedido
  - mesma chave + payload diferente → 409
- Botão desabilitado durante o envio e reenvio após timeout usando a mesma chave
- Estados `pending` / `confirmed` / `rejected`; `confirmed` e `rejected` são terminais
- Recupera o pedido pendente após refresh ou reconexão (GET do pedido pelo id/chave salvo)
- Falhou: carrinho intacto. Confirmou: remove **só os itens e quantidades comprados**

### 2.5 Conta e sessão

- Cadastro, login, logout, `GET /session`, expiração (401 → redireciona para login preservando a rota e o estado do checkout)
- Sessão recuperável após refresh
- Logout ou troca de usuário: `queryClient.clear()`, desconectar o socket, limpar o storage privado
- Rotas privadas (`beforeLoad` no Router): checkout, perfil, carteiras, favoritos, pedidos
- Mock guarda **hash** da senha (WebCrypto SHA-256 + salt), nunca a senha em claro

### 2.6 Integração e estado

- Contratos tipados (zod schemas → tipos), usados no mock e no cliente
- Estados de loading (skeleton com shimmer), vazio, erro, sucesso e refetch em background
- Invalidação após mutations e após eventos do socket
- **Pelo menos 1 update otimista com rollback** → favoritos (é o lugar natural)
- Documentar a política de cache, retries e sincronização

### 2.7 REST (mínimo)

```
POST /auth/register     POST /auth/login     GET /auth/session     POST /auth/logout
GET  /nfts?q&filters&sort&page&pageSize       GET /nfts/:id
GET  /favorites         POST /favorites/:id   DELETE /favorites/:id
GET  /cart              POST /cart/items      PATCH /cart/items/:id   DELETE /cart/items/:id
POST /quote             (cupom, disponibilidade, descontos, taxas, total, quoteId, expiresAt)
POST /orders            (header Idempotency-Key)   GET /orders/:id
GET  /profile           PATCH /profile        POST /profile/avatar    POST /profile/password
GET  /wallets           POST /wallets         PATCH /wallets/:id
```

Envelope de erro padronizado: `{ code, message, fieldErrors? }` com 400/422 (validação), 401 (sessão), 403 (permissão), 404, 409 (conflito/disponibilidade/idempotência), 503 (falha transitória).

### 2.8 MSW

- Mocks só na camada de rede. **Zero** dado fake em componentes, hooks ou no cliente Axios
- "DB" em memória, persistido em localStorage, com estado consistente entre catálogo, favoritos, carrinho, perfil, carteiras e pedidos
- **Reset** que restaura um cenário conhecido
- Ativado por env (`VITE_ENABLE_MOCKS=true`), **inclusive no build de produção/deploy**
- Cenários configuráveis e determinísticos (ex.: `?scenario=slow`, um painel dev e localStorage):
  sucesso, vazio, latência variável, fora de ordem, offline, 4xx/5xx, sessão expirada, 401/403, conflito de cadastro, cupom inválido/expirado, preço alterado/esgotado no checkout, timeout após criar pedido, pagamento confirmado, pagamento recusado
- Fixtures: NFTs suficientes para paginar e filtrar (≥ 40), ≥ 2 usuários
- Socket.IO via `@mswjs/socket.io-binding` (usa a interceptação de WebSocket do MSW). Cliente com `transports: ['websocket']`. Documentar a limitação: sem long-polling, roda só no browser e não existe servidor real
- Mudar o dado mock atualiza o REST **e** emite o evento correspondente

### 2.9 Socket.IO

- `nft.updated` → catálogo, detalhe e carrinho
- `order.updated` → status do pedido, tela de confirmação ou recusa
- Payload: `{ eventId, resource: { type, id }, version, data }`
- Cliente: dedupe por `eventId` e ignora `version <= versão atual` (nunca regride)
- `reconnect` → invalida ou refaz as queries ativas (reconciliação com o REST)
- Socket autenticado por token; troca de usuário desconecta e reconecta; evento de sessão antiga é descartado
- Listeners removidos no cleanup do `useEffect`

### 2.10 UI, responsividade e a11y

- Fidelidade ao Figma (tokens de cor, tipografia, espaçamentos no `tailwind.config`/CSS vars) e shadcn adaptado
- Funcionar em 390 / 768 / 1440 sem overflow horizontal e com zoom de 200%
- Skeleton com shimmer em catálogo, detalhe e resumo do carrinho, mesmas dimensões do conteúdo (CLS ≈ 0) e respeitando `prefers-reduced-motion`
- Teclado e foco visível, focus trap em dialog/drawer (o Radix já faz), labels e `aria-describedby` nos erros, alt nas imagens, contraste, estado que não depende só de cor, `aria-live` para mutations e eventos

### 2.11 Playwright

12 cenários do CHALLENGE (seção 9), em Chromium desktop + mobile. Também:

- Regressão visual: início, detalhe, carrinho e pagamento, com baselines versionadas e dados estáveis
- Cada teste parte de um estado isolado (reset do DB mock e storage limpo)
- `page.clock` para o relógio, cenário de latência controlado e disparo de eventos pela camada de mock
- Relatório HTML e `trace: 'retain-on-failure'`

### 2.12 Lighthouse

- Início e detalhe × mobile e desktop × 3 execuções, reportando a mediana
- Metas: Perf ≥ 90, A11y ≥ 95, BP ≥ 95, SEO ≥ 90. Registrar LCP, CLS e TBT
- Config versionada (`lighthouserc.cjs`), relatórios HTML/JSON, versões das ferramentas e ambiente
- Build otimizado **com** mocks ativos (sem atalhos só para ganhar nota)

### 2.13 Entrega

- Repositório, lockfile e URL pública (Vercel com rewrite SPA)
- `README.md`: setup, env, credenciais fictícias, cenários e reset, comandos, como reproduzir as falhas
- `ARCHITECTURE.md`: contratos REST e eventos, sessão, carrinho, cache, reconciliação REST × socket, limitações, decisões de UX e desvios do Figma
- Scripts: `dev`, `build`, `preview`, `typecheck`, `lint`, `test:e2e`, `lighthouse`

---

## 3. Stack sugerida (complementos)

- **Vite + pnpm**, TanStack Router **file-based** (plugin do Vite)
- **zod** para contratos e search params, **react-hook-form** + `@hookform/resolvers`
- **big.js** para ETH
- **sonner** (toast do shadcn) com aria-live
- **Fixtures JSON estáticas** (mais estáveis para a regressão visual) ou `@faker-js/faker` com seed fixa, só dentro de `src/mocks`
- **Vitest** para unit (dinheiro, reducer de versão de eventos, merge de carrinho)
- **@axe-core/playwright**, **@lhci/cli**
- ESLint (typescript-eslint, jsx-a11y, plugin do TanStack Query) + Prettier

### Estrutura

```
src/
  app/            # providers, queryClient, router
  routes/         # file-based (TanStack Router)
  features/
    catalog/ nft/ cart/ checkout/ orders/ auth/ profile/ wallets/ favorites/
      api.ts      # funções axios + queryOptions
      hooks.ts    # useQuery/useMutation
      components/
  shared/
    api/          # axios instance, interceptors, error mapping
    contracts/    # zod schemas (REST + eventos), compartilhados com os mocks
    query/        # keys.ts (factories com userId)
    realtime/     # socket client, dedupe/versão, bindings p/ query cache
    money/        # big.js helpers
    ui/           # shadcn adaptado
  mocks/
    db/           # estado + persistência + reset
    fixtures/
    handlers/     # REST
    socket/       # socket.io-binding
    scenarios/    # latência, falhas, toggles
    devtools/     # painel de cenários (pode usar window.__mock)
    browser.ts
e2e/
lighthouse/
docs/
```

---

## 4. Detalhe das fases

### Fase 0: Fundação

1. Vite + React + TS strict, Tailwind e shadcn init, ESLint/Prettier
2. TanStack Router (file-based), Query (devtools só em dev), instância do Axios
3. MSW no browser ativado por env, carregado **antes** do primeiro render
4. Deploy na Vercel **já no início** (rewrite SPA, `mockServiceWorker.js` em `public/`). Testar o refresh numa rota profunda
5. Playwright configurado (projetos desktop + mobile) com um smoke test
6. Esqueleto do README e do ARCHITECTURE

### Fase 1: Design system

- Tokens do FIGMA.md, fontes self-hosted (woff2) e assets em `public/`
- Header/nav (desktop + tab bar mobile), footer, botões, inputs, cards, badge, skeleton com shimmer e reduced-motion

### Fase 2: Contratos + camada de mocks — _a base de tudo_

- Schemas zod de todos os recursos, do envelope de erro e dos eventos
- DB mock (memória + localStorage + `reset()`), fixtures (≥ 40 NFTs, 2 usuários, cupons válido/expirado)
- Handlers REST com auth via token, versões nos recursos e idempotência de pedidos
- Engine de cenários: latência (fixa/variável com seed), offline (`HttpResponse.error()`), timeout, códigos de erro e toggles por endpoint
- Socket via `@mswjs/socket.io-binding`: emitir `nft.updated` quando o DB muda e `order.updated` com delay para pending → confirmed/rejected
- **API de controle** dos mocks (`window.__mock.{reset, setScenario, updateNft, emit...}`) usada pelo painel dev e pelos testes. Ela altera o DB mock, e o DB emite pelo socket (nunca toca a UI)

### Fase 3: Auth e sessão

- Login, cadastro, logout, `GET /session` no boot, guard `beforeLoad`, `?redirect=`
- Interceptor 401 → limpa a sessão e redireciona preservando o contexto
- Logout/troca de usuário: `queryClient.clear()`, `socket.disconnect()`, limpar storage privado

### Fase 4: Catálogo e detalhe

- Search params validados, filtros/ordem/paginação/busca com debounce, reset de página, cancelamento
- Destaques, skeletons, vazio/erro/retry
- Detalhe: galeria, edições, quantidade com limite, 404, edição esgotada
- Favoritos com **update otimista + rollback** e toast acessível

### Fase 5: Carrinho e cotação

- Carrinho do visitante (local) → merge no login, carrinho do servidor autenticado
- Mutations de item, cupom e resumo vindo de `POST /quote`
- Handler de `nft.updated` → atualiza o cache, avisa (aria-live) e refaz a cotação

### Fase 6: Checkout, pedido e recibo — _maior risco_

- Formulário + carteira/rede + conexão simulada (conectar, recusar, desconectar)
- Revisão → re-cotação → diff → reconfirmar
- Idempotency-Key persistida, botão travado, retry após timeout com a mesma chave
- Tela de pedido pendente que acompanha `order.updated` e faz fallback por refetch na reconexão
- Recibo do snapshot e remoção parcial do carrinho após confirmação

### Fase 7: Perfil e carteiras

- Formulários com erro de campo vindo da API (`fieldErrors` → `setError`), avatar (upload → dataURL no mock), senha, carteiras principal e secundária

### Fase 8: Testes E2E + visual

- Fixture do Playwright: `reset` + cenário por teste via `addInitScript`/localStorage
- Os 12 cenários, mais axe em cada tela principal
- Snapshots com animações desligadas, fontes carregadas e dados estáveis. **Gerar as baselines no mesmo SO do CI** (imagem Docker oficial do Playwright) para evitar diff por fonte

### Fase 9: Performance e Lighthouse

- Code splitting por rota, preload da imagem LCP, `fetchpriority="high"`, imagens WebP com `width/height`, `font-display: swap` + preload, meta tags/descrição/`robots.txt` (SEO)
- `lhci` com 3 runs × 2 presets × 2 páginas, script que extrai as medianas para um markdown
- Ponto de atenção: o registro do service worker do MSW atrasa o primeiro render. Medir e documentar

### Fase 10: Docs e polimento

- README e ARCHITECTURE completos, revisar 390/768/1440 e zoom 200%, rodar tudo a partir de um clone limpo

Prioridade pelo peso da nota: fluxos + visual (40 pts) → integração (15) → realtime + mocks (20) → testes (10).

---

## 5. Extras que agregam (opcionais, em ordem de custo-benefício)

1. **Painel de cenários (dev toolbar)** flutuante, também no deploy: escolher cenário, resetar DB, disparar `nft.updated`, derrubar/reconectar o socket. Facilita muito a vida do avaliador e quase cumpre o requisito de "configurável" sozinho
2. **GitHub Actions**: typecheck, lint, unit, E2E (com upload do report/traces) e Lighthouse CI com os relatórios como artifact
3. **Vitest** nos pontos críticos: dinheiro, dedupe/versão de eventos, merge de carrinho e idempotência do mock
4. **axe-core** nos E2E, como evidência de a11y
5. **Indicador de conexão** do socket (online / reconectando / offline) e banner de "você está offline"
6. **Prefetch** de rota e dados no hover/foco do card (`preload: 'intent'` do Router)
7. **Diff visual** de preço alterado no checkout ("era 0.45 ETH → agora 0.52 ETH")
8. **Sincronização entre abas** (BroadcastChannel/`storage` event) para carrinho e logout
9. **ADRs curtos** no ARCHITECTURE (por que big.js, por que carrinho servidor+local, etc.)
10. Vídeo/GIF curto no README mostrando os fluxos de falha

Evite: SSR/Next (a stack pede Router SPA), i18n, dark mode que não esteja no Figma e Storybook. Custam tempo e não pontuam.

---

## 6. Riscos e pegadinhas

- **socket.io-binding + MSW**: validar na Etapa 2 que funciona no **build de produção** e no Playwright. É o maior risco técnico
- **Respostas fora de ordem**: precisam de cancelamento real (`signal` no Axios) e de um teste que prove isso
- **Isolamento por usuário**: queryKeys privadas incluem o `userId`; o socket reconecta com outro token; o storage é escopado por usuário
- **Precisão do ETH**: nenhum `parseFloat` no caminho do dinheiro
- **Recibo**: renderizar só a partir do snapshot do pedido, nunca do cache do catálogo
- **Visual regression instável**: shimmer, fontes e datas → desligar animações, `page.clock` e aguardar `document.fonts.ready`
