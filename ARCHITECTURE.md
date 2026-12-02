# Arquitetura

> Cobre as Fases 0–10.

## Visão geral

SPA em Vite + React 19 + TypeScript strict. Roteamento file-based com TanStack Router
(`src/routes`, árvore gerada em `src/routeTree.gen.ts` por `tsr generate`/plugin do Vite),
estado remoto com TanStack Query e REST via uma única instância Axios (`apiClient`).
MSW simula a API e o Socket.IO na camada de rede, inclusive no deploy.

```
src/app       providers, queryClient, router
src/routes    rotas (file-based)
src/features  catalog, nft, cart, checkout, orders, auth, profile, wallets, favorites
src/shared    api (apiClient) · contracts · query (keys.ts) · realtime · money (big.js) · ui (shadcn) · layout
src/mocks     db, fixtures, handlers, socket, scenarios, devtools  ← único lugar com dados fictícios
```

## Contratos REST e eventos

Schemas zod em `src/shared/contracts` (tipos via `z.infer`). Os handlers MSW validam a
request com o mesmo schema e só respondem dados que passam no schema de resposta; o cliente
faz `Schema.parse(res.data)`. Base: `VITE_API_URL` (padrão `/api`). Autenticação:
`Authorization: Bearer <token>`. ETH é sempre string decimal; recursos mutáveis têm `version`.

| Método e rota                      | Request                                                                             | Response                                                                            | Erros                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `POST /auth/register`              | `RegisterRequest`                                                                   | 201 `AuthResponse`                                                                  | 422 VALIDATION · 409 EMAIL_TAKEN / USERNAME_TAKEN                                      |
| `POST /auth/login`                 | `LoginRequest`                                                                      | `AuthResponse`                                                                      | 422 VALIDATION / INVALID_CREDENTIALS                                                   |
| `GET /auth/session`                | —                                                                                   | `SessionResponse`                                                                   | 401 UNAUTHENTICATED / SESSION_EXPIRED                                                  |
| `POST /auth/logout`                | —                                                                                   | 204                                                                                 | — (idempotente)                                                                        |
| `GET /nfts`                        | `q, collections, networks, minPrice, maxPrice, tab, featured, sort, page, pageSize` | `NftListResponse` (+ facetas)                                                       | 400 VALIDATION                                                                         |
| `GET /nfts/:id`                    | —                                                                                   | `Nft`                                                                               | 404 NOT_FOUND                                                                          |
| `GET /favorites`                   | —                                                                                   | `FavoritesResponse`                                                                 | 401                                                                                    |
| `POST · DELETE /favorites/:nftId`  | —                                                                                   | `FavoriteToggleResponse`                                                            | 401 · 404                                                                              |
| `GET /cart`                        | —                                                                                   | `Cart`                                                                              | 401                                                                                    |
| `POST /cart/items`                 | `AddCartItemRequest`                                                                | 201 `Cart`                                                                          | 401 · 404 · 409 AVAILABILITY · 422                                                     |
| `PATCH /cart/items/:id`            | `UpdateCartItemRequest`                                                             | `Cart`                                                                              | 401 · 404 · 409 AVAILABILITY                                                           |
| `DELETE /cart/items/:id`           | —                                                                                   | `Cart`                                                                              | 401 · 404                                                                              |
| `POST /cart/merge`                 | `MergeCartRequest` + `Idempotency-Key` opcional                                     | `MergeCartResponse`                                                                 | 401 · 422                                                                              |
| `POST /quote`                      | `QuoteRequest` (visitante ou logado)                                                | `Quote` (`quoteId`, linhas, `issues`, subtotal, desconto, taxa, total, `expiresAt`) | 422 COUPON_INVALID / COUPON_EXPIRED                                                    |
| `POST /orders`                     | `CreateOrderRequest` + header `Idempotency-Key`                                     | 201 `Order` (pending) · 200 se reenvio                                              | 400 sem chave · 409 IDEMPOTENCY / QUOTE_STALE / AVAILABILITY (`details.changes`) · 422 |
| `GET /orders/:id`                  | —                                                                                   | `Order` (com `snapshot` imutável)                                                   | 401 · 404 (também para pedido de outro usuário)                                        |
| `GET /profile` · `PATCH /profile`  | `UpdateProfileRequest`                                                              | `Profile`                                                                           | 401 · 409 USERNAME_TAKEN / EMAIL_TAKEN · 422                                           |
| `POST /profile/avatar`             | `AvatarRequest` (data URL ≤ 1 MB ou `null`)                                         | `Profile`                                                                           | 401 · 422                                                                              |
| `POST /profile/password`           | `ChangePasswordRequest`                                                             | `{ ok: true }`                                                                      | 401 · 422 (`fieldErrors.currentPassword`)                                              |
| `GET /wallets` · `POST /wallets`   | `CreateWalletRequest`                                                               | `WalletsResponse` · 201 `Wallet`                                                    | 401 · 409 CONFLICT (papel ocupado) · 422                                               |
| `GET · DELETE /wallets/connection` | —                                                                                   | `WalletConnectionResponse` (`null` = desconectada)                                  | 401                                                                                    |
| `POST /wallets/connection`         | `ConnectWalletRequest`                                                              | 201 `WalletConnectionResponse`                                                      | 401 · 404 · 409 WALLET_REJECTED · 422 (`fieldErrors.type`)                             |
| `PATCH /wallets/:id`               | `UpdateWalletRequest` (com `version`)                                               | `Wallet`                                                                            | 401 · 404 · 409 CONFLICT (versão) · 422                                                |

Envelope de erro (`ApiError`): `{ code, message, fieldErrors?, details? }`. Qualquer rota
pode responder 503 UNAVAILABLE (falha transitória) ou 403 FORBIDDEN conforme o cenário.
O `apiClient` converte toda falha em `ApiRequestError` (status 0 = sem conexão/timeout).
Login inválido usa 422, não 401: o 401 fica reservado para "sessão inválida", que dispara o
redirecionamento para o login.

### Eventos Socket.IO

| Evento          | Destino                                  | `data`                                                              |
| --------------- | ---------------------------------------- | ------------------------------------------------------------------- |
| `nft.updated`   | todos os clientes (visitantes inclusive) | `name, price, compareAtPrice, available, editions[{id, available}]` |
| `order.updated` | só os sockets do dono (`userId`)         | `status, txHash, explorerUrl, rejectionReason`                      |

Todo evento tem `eventId` (estável, para dedupe), `resource: { type, id }`, `version` (versão
do recurso depois da mudança) e `emittedAt`. O cliente (`src/shared/realtime`):

- **dedupe** por `eventId` (memória limitada) e **descarta `version <=`** à última aplicada
  (`event-guard.ts`, com testes unitários), então nunca regride;
- aplica no cache com checagem de `version` (detalhe, listas, favoritos), invalida carrinho e
  **cotações** (os totais sempre voltam da API) e anuncia a mudança numa região `aria-live`;
- descarta `order.updated` de outro `userId`; troca de sessão recria o socket com o novo token
  e um guard novo;
- na **reconexão** invalida as queries ativas (catálogo, detalhe e dados do usuário) para
  reconciliar com o REST, porque eventos emitidos durante a queda se perdem;
- sem conexão, mostra um aviso visível: tentando a primeira conexão (`retrying`), reconectando
  (`reconnecting`) ou recusado pelo servidor (`offline`, sem nova tentativa automática);
- remove todos os listeners no cleanup do `useEffect`.

## Camada de mocks (MSW)

- **Ativação**: ligada a menos que `VITE_ENABLE_MOCKS=false`, inclusive no build de produção e
  no deploy (não existe backend). `src/main.tsx` faz `import()` de `src/mocks/browser.ts` e
  espera o worker subir **antes** do primeiro render. Se ele não subir, mostra uma página de
  erro com "Tentar novamente".
- **DB** (`src/mocks/db`): estado em memória persistido em `localStorage`
  (`kurio:mock:db:v1`), consistente entre catálogo, favoritos, carrinho, cotações, pedidos,
  perfil e carteiras. `reset()` restaura o seed inteiro (sessões e pedidos inclusive). Toda
  mudança de NFT passa por `db.updateNft()`, que incrementa a versão, persiste e emite
  `nft.updated`. Pagamentos pendentes são retomados após refresh. Pedido pendente não reserva
  estoque: se as unidades acabarem antes da confirmação, ele termina `rejected`.
- **Fixtures** (`src/mocks/fixtures`): 48 NFTs gerados com seed fixa a partir dos nomes,
  preços e das 4 artes do Figma (as 9 primeiras são exatamente as do layout), 9 coleções,
  3 redes, edições 1/1, 1/10, 1/50 e ABERTA (duas obras totalmente esgotadas), 2 usuários e
  2 cupons. As contagens do filtro vêm dos dados reais, não dos números do Figma.
- **Senhas**: SHA-256 (WebCrypto) de `salt:senha`, com salt aleatório por usuário.
- **Cenários** (`src/mocks/scenarios`): latência fixa ou variável com seed, offline
  (`HttpResponse.error()`), respostas fora de ordem, erros por rota (com contagem: "falha 2×,
  depois funciona"), sessão expirada, 401/403, conflito de cadastro, preço alterado ou edição
  esgotada no checkout, timeout do catálogo ou após criar o pedido (a resposta nunca chega) e pagamento confirmado/recusado/pendente.
  Lista completa no README.
- **Controle**: `window.__mock` (`src/mocks/control.ts`), usado pelos E2E e pelo painel dev
  (`src/mocks/devtools`, também no deploy; `?devtools=0` esconde). Ele só altera o db/cenário;
  o db emite pelo socket. A UI da aplicação nunca o chama.

### Transporte do tempo real e limitações

Socket.IO simulado com a interceptação de WebSocket do MSW + `@mswjs/socket.io-binding`:

- O cliente usa `transports: ['websocket']`: **sem long-polling** (o binding só fala WebSocket).
- Roda **só no browser** e **não existe servidor real**; a URL (`VITE_SOCKET_URL`, padrão
  `wss://realtime.kurio.mock`) nunca resolve fora do mock.
- O MSW remove o prefixo `/socket.io/` antes de casar a URL, então o handler é
  `ws.link(SOCKET_URL)`.
- O binding responde o handshake com um `sid` fixo e não tem salas, broadcast nem heartbeat.
  O mock mantém um registro de conexões com "sala" por usuário, envia ping a cada 20 s (o
  cliente derrubaria a conexão aos 30 s) e valida o token do pacote CONNECT
  (`auth: { token }`): token inválido ou expirado recebe CONNECT_ERROR.
- `socket.io-client` é carregado sob demanda depois que o MSW sobe: o engine.io guarda
  `globalThis.WebSocket` quando o módulo é avaliado e, se carregasse antes, abriria um
  WebSocket real.
- Queda simulada (`dropConnection`) fecha as conexões e recusa as novas com `error` + `close`,
  como um handshake que falhou; o cliente tenta de novo com backoff (0,5 s a 3 s).

## Sessão e isolamento por usuário

- **Chaves**: `src/shared/query/keys.ts` monta todas as query keys. Dados privados ficam sob
  `['user', userId, …]` e o storage privado em `kurio:user:<userId>:…`.
- **Token** no `localStorage`, header `Authorization` no `apiClient`, `GET /auth/session` como query
  (refresh recupera a sessão) e socket autenticado.
- **Guard**: toda rota privada fica sob o layout `_private`, cujo `beforeLoad` manda o visitante para
  `/login?redirect=…`. `redirect` só aceita caminho interno. Login e cadastro entram, gravam a
  sessão no cache (o guard lê o cache) e voltam ao `redirect`.
- **Expiração**: qualquer 401 revalida a sessão. Se ela acabou, caem o token e o cache sob
  `['user']`, um aviso aparece e o guard leva ao login com o caminho de volta. O storage privado do
  usuário fica, para ele retomar; entrar com outra conta apaga o dos demais.
- **Logout com compra em aberto** (tentativa sem resposta ou pedido pendente): pede confirmação, porque
  sair apaga a `Idempotency-Key` do dispositivo. Guardá-la deixaria dados pessoais após o logout.
- **Logout**: `POST /auth/logout` (4 s; sem resposta, sai deste dispositivo mesmo assim e avisa),
  apaga token e storage privado, `queryClient.clear()` e remonta a árvore (`key` = época da sessão).
  A remontagem é necessária porque `clear()` solta os observers montados; ela também desmonta o
  `RealtimeProvider`, que remove os listeners e chama `socket.disconnect()`.
- **Outra aba**: o evento `storage` do token limpa o cache e roda o guard de novo. O db mock também
  segue o `storage`: cada aba tem o seu "servidor" sobre o mesmo storage e, sem isso, a sessão
  criada numa aba seria desconhecida (401) nas outras. Eventos do socket não atravessam abas.
- Falha de rede ou 5xx ao verificar a sessão não vira "visitante": o token fica e um aviso oferece
  nova tentativa. Resposta de uma sessão anterior é descartada (401 tardio, carrinho, perfil).
- **Formulários** (react-hook-form + zod): usam os schemas dos contratos; `fieldErrors` da API vão
  para os campos e o resto vira alerta do formulário. Refetch não sobrescreve campo editado.
- O carrinho do visitante vai para a conta no primeiro `GET /cart` após o login (abaixo).

## Dinheiro

ETH trafega como **string decimal** (API ⇄ cache ⇄ UI). Contas e formatação ficam em
`src/shared/money` (big.js, precisão de 18 casas, arredondamento half-up). Nada de `number`,
`parseFloat` ou `toFixed` em float. O total final do checkout é sempre o da cotação da API.
Formatação usa `.` como separador decimal, igual aos rótulos de preço do Figma ("1.19 ETH").
Testes unitários: `pnpm test:unit`.

## Catálogo e detalhe

- **URL como estado**: busca, filtros, preço, vitrine, ordenação e página ficam nos search params
  (`src/features/catalog/search.ts`, zod). Valor ausente = padrão (`page 1`, `sort recent`);
  valor inválido cai no padrão. `src/app/search-params.ts` troca o parser do Router, que
  transformaria `minPrice=1.10` em `number`: aqui tudo continua string.
- Toda mudança de filtro cria uma entrada no histórico e volta para a página 1. Busca com
  debounce de 300 ms.
- **Respostas fora de ordem**: a query key contém todos os parâmetros e o `signal` do Query vai
  para o Axios, então a requisição anterior é cancelada. `keepPreviousData` mantém a grade
  (esmaecida, com "Atualizando…") durante a troca.
- **Detalhe**: edição inicial = primeira com estoque; quantidade limitada por
  `min(available, maxPerOrder)` e derivada no render, então um `nft.updated` que reduz o estoque
  ajusta a tela. Se a edição escolhida esgota, a tela avisa e trava a compra.
- **Comprar** adiciona ao carrinho e vai para `/carrinho`. Visitante: só referências (NFT, edição,
  quantidade) em `localStorage`, até o merge no login.

- **Faixa de preço**: o slider anda em centésimos de ETH (mínimo arredondado para baixo, máximo
  para cima); o valor aplicado segue como string decimal. Faixa invertida na URL é descartada.

## Carrinho, cotação e checkout

- **Dois carrinhos, uma tela** (`useCart`): servidor para quem tem sessão, `localStorage` (só
  referências) para visitante. Com sessão e itens do visitante, a query do carrinho faz
  `POST /cart/merge` no lugar do `GET`: falhou, a tela mostra erro e tenta de novo. A
  `Idempotency-Key` do merge é persistida por usuário e conteúdo; sem ela, um reenvio após resposta
  perdida somaria as quantidades outra vez (motivo da mudança no contrato).
- **Quantidades**: otimistas, em fila (`scope`); só a última resposta é gravada e, em falha, volta a
  última quantidade confirmada. A fila não sobrevive a um refresh no meio dela.
- **Cotação**: `POST /quote` é uma query (chave = itens, cupom e rede). Todo total exibido é dela.
  O cupom é validado por uma cotação antes de ser guardado; se deixar de valer, sai com aviso.
- **Mudança em tempo real**: `nft.updated` invalida a cotação. O carrinho guarda o último preço visto
  e mostra "era X → agora Y" até o usuário dispensar (também se mudou com a página fechada); fora
  do carrinho, um toast. Item sem estoque bloqueia a finalização.
- **Conexão de carteira**: simulada pela API (`/wallets/connection`), para a recusa vir do mock e não
  da tela. Vale para uma carteira, um provedor e uma rede; mudou um deles, conecta de novo.
  `POST /orders` não a exige: é uma trava da interface.
- **Revisão**: guarda a cotação que o usuário viu. Qualquer diferença (preço, quantidade, estoque,
  cupom, rede, taxa, total) mostra o diff e exige aceite. Ao confirmar, recota sempre e só envia se
  nada mudou; o 409 da API cobre o instante final.
- **Tentativa** (`features/orders/attempt.ts`): chave e corpo vão para o storage privado **antes** do
  envio. Resposta 4xx definitiva encerra a tentativa; sem resposta, 5xx ou 401, ela fica e a página
  só oferece "Verificar pedido", que reenvia a mesma chave e o mesmo corpo. Com pedido pendente,
  `/pagamento` leva a ele. Estado terminal encerra a tentativa e, se confirmado, invalida o carrinho
  (a API retira só o comprado).
- **Pedido** (`/pedido/:id`): `order.updated` muda o estado; reconexão refaz a query e há um refetch de
  15 s enquanto pendente (o evento não atravessa abas no mock). O recibo só existe com
  `status === 'confirmed'` e usa apenas o `snapshot`.
- O rascunho do formulário fica em `sessionStorage` por usuário (refresh e sessão expirada).

## Cache, retries e sincronização REST × socket

Defaults atuais (`src/app/query-client.ts`): `staleTime` 30 s, `gcTime` 5 min, 1 retry em
queries (nunca em 4xx) e nenhum em mutations, sem refetch on focus. A listagem do catálogo não
tem retry automático: a falha aparece na hora com "Tentar novamente". O Router usa `defaultPreload: 'intent'`
com `defaultPreloadStaleTime: 0` para deixar a frescura dos dados com o Query. Os loaders disparam as queries sem esperar por elas:
a tela abre com skeletons e cada seção cuida do próprio erro.

| Mutation / evento             | Cache                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| Favoritar / desfavoritar      | otimista em `favorites`; rollback só do item; invalida `favorites` ao fim da última   |
| Adicionar ao carrinho (conta) | grava `cart` com a resposta e invalida `cart`; em erro, invalida o detalhe do NFT     |
| Quantidade / remoção          | otimista em `cart` (quantidade); grava a última resposta e invalida `cart`            |
| Cupom                         | grava a cotação validada; o código entra na chave da cotação                          |
| Conectar / desconectar        | grava `wallet-connection`                                                             |
| Criar pedido                  | grava `orders/:id`; recusado, invalida `cart` e `quote`                               |
| `order.updated`               | patch versionado + invalidação do pedido; confirmado, invalida `cart`                 |
| `nft.updated`                 | patch versionado + invalidação de catálogo e detalhe (ordem, filtros e facetas mudam) |
| Perfil e avatar               | grava `profile` com a resposta; invalida `session` (nome e avatar do header)          |
| Salvar carteira               | grava em `wallets` com a resposta; invalida `wallets` (também em erro: 409 de versão) |
| Login / cadastro              | remove `['user']` e grava `session`                                                   |
| Logout                        | `clear()` e grava `session = null`                                                    |
| 401 em qualquer chamada       | invalida `session`                                                                    |

## UI e design system

- Tokens do Figma em `src/index.css` (CSS vars em `:root` → `@theme inline` do Tailwind v4).
  Mapeamento shadcn: `background`=ink, `card`=surface-card, `popover`=surface-raised,
  `primary`=primary (texto ink), `secondary`=surface-dark, `muted-foreground`=text-secondary,
  `border`/`input`=border, `ring`=primary-light, `destructive`=error.
- Roboto Mono variável (woff2 latin + latin-ext) self-hosted em `public/fonts`,
  `font-display: swap` e preload do subset latin.
- Componentes shadcn adaptados em `src/shared/ui` (Button, Badge com variante `rare`, Input,
  Separator, Sheet, Skeleton, Sonner).
- Layout: `SiteHeader` (desktop ≥ 1024px), `MobileDrawer` (< 1024px), `MobileTabBar`
  (< 768px), `SiteFooter`. Destinos fora do escopo mostram um toast "em breve".
- Skeleton: shimmer em CSS (`@keyframes shimmer`), oculto de leitores de tela; o container
  (`SkeletonGroup`) anuncia "Carregando…" com `role="status"`/`aria-busy`. Com
  `prefers-reduced-motion` vira um bloco estático. Cada skeleton reproduz a caixa do conteúdo
  final (ex.: `NftCardSkeleton` = moldura do card 206 + arte quadrada de raio 15px).

### Desvios do Figma

| Item                                     | Figma                             | Implementado                                                                 | Motivo                                                            |
| ---------------------------------------- | --------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Escala tipográfica                       | ~60 variações                     | 10 tokens (`display` 43/70 … `2xs` 10)                                       | Consistência; orientação do FIGMA.md                              |
| Texto de erro                            | `#ED1B2E`                         | `#FF4D5C` para texto (o vermelho original segue em fundos)                   | 4,39:1 sobre ink; o novo dá 5,9:1                                 |
| Ícones                                   | Iconly (Curved)                   | lucide-react                                                                 | Já vem com o shadcn                                               |
| Ícones do footer                         | Letras "W", "C", "D" nos círculos | ShieldCheck, Palette, BellRing                                               | Parecem glifos de ícone faltando                                  |
| Redes sociais                            | Ícones do pacote                  | Paths do simple-icons (CC0) inline; LinkedIn desenhado à mão                 | simple-icons removeu o LinkedIn; inline evita 5 MB no bundle      |
| Menu do header                           | Desalinhado com o logo            | Centralizado verticalmente; ativo com barra de 3px sobre o divisor           | Problema conhecido do layout                                      |
| Divisor do header                        | —                                 | token `border-soft`                                                          | Tom mais próximo do PNG                                           |
| Navegação mobile                         | Só tab bar inferior               | Tab bar **e** barra superior (logo, busca, carrinho, menu) com drawer        | Acesso a Criadores/Aprenda/Carteiras e ao login no mobile         |
| Botão central da tab bar (scan)          | Ação de scan                      | Toast "em breve"                                                             | Fora do escopo                                                    |
| Busca no desktop                         | Só o ícone no header              | Campo acima da grade; o ícone leva o foco até ele                            | O layout não desenha o campo                                      |
| Título do hero no mobile                 | "Seja dono da cultura digital"    | Mesmo título do desktop, no card do mobile                                   | Um único `h1`                                                     |
| Destaques do hero                        | 3 pontos sem estado               | 3 botões; o ativo é mais largo; sem autoplay                                 | Teclado e WCAG 2.2.2                                              |
| Filtros                                  | Uma linha colorida                | Checkbox (várias opções) com ícone de confirmação                            | Filtros combináveis; estado não só por cor                        |
| Grade do catálogo                        | Cards irregulares                 | Frame 206 em todos; 3 colunas a partir de 768px                              | Problema conhecido do layout                                      |
| Ações no hover do card                   | Carrinho, favoritar, ver          | Favoritar; o card inteiro leva ao detalhe                                    | Comprar exige escolher a edição                                   |
| Preço na faixa                           | "0,02 - 12,30"                    | "0.02 - 12.30"                                                               | Mesmo separador dos outros preços                                 |
| Contrato e direitos autorais             | Textos trocados                   | Cada texto no seu rótulo, com dados da API                                   | Erro do layout                                                    |
| Galeria do detalhe                       | 4 miniaturas iguais               | As imagens que a API devolve (2)                                             | Sem repetir dado falso                                            |
| Carrinho no detalhe (desktop)            | Só Comprar e Favoritar            | Botão extra só para adicionar, como no mobile                                | Continuar navegando                                               |
| Mais desta coleção                       | Carrossel com pontos              | Até 5 cards (4 no mobile), sem carrossel                                     | Cabe na linha                                                     |
| Comentários e blog                       | Conteúdo não definido             | Nota média; "Ler mais" mostra "em breve"                                     | Fora do escopo                                                    |
| Detalhe no mobile                        | Imagem sob o painel               | Painel depois da imagem e das miniaturas; barra de compra fixa               | A arte inteira fica visível                                       |
| Login e cadastro                         | Modal sem backdrop                | Dialog com backdrop de 60%; tela cheia no mobile, com botão de fechar        | Problema conhecido do layout; saída sem login                     |
| Campos do login e do cadastro            | Só placeholder                    | Placeholder + label para leitores de tela                                    | Acessibilidade                                                    |
| Ícone do Facebook                        | "f" solto                         | Marca oficial atual                                                          | Mesmo path do footer                                              |
| Botão Entrar com sessão                  | Sempre "Entrar"                   | Nome (e avatar) do usuário, leva ao perfil                                   | O layout não desenha o estado logado                              |
| Nome ENS e apelido no perfil             | Obrigatórios                      | Opcionais                                                                    | O contrato aceita nulo; não travar a troca de senha de conta nova |
| Salvar do perfil                         | Um botão                          | Um botão, duas requisições (dados e senha); o avatar salva na escolha        | Endpoints separados                                               |
| Perfil e carteiras no mobile             | Sem frame                         | Menu lateral vira faixa rolável; campos em uma coluna                        | Adaptação                                                         |
| Carteira secundária                      | "Adicionar"                       | Adicionar/Editar/Cancelar abrem o formulário; "Igual à principal" é checkbox | Estados não desenhados                                            |
| Resumo do carrinho no mobile             | Painel fixo                       | Painel no fluxo da página                                                    | Fixo, cobriria quase metade da tela                               |
| Sugestões do carrinho                    | Carrossel com pontos              | Até 5 cards (4 no mobile)                                                    | Cabe na linha                                                     |
| Edição no carrinho e no pagamento        | Só o ID do token (desktop)        | ID e edição                                                                  | Duas edições do mesmo NFT seriam iguais                           |
| Endereço, secundária e tipo no pagamento | Editáveis                         | Somente leitura, da carteira escolhida                                       | A compra usa carteiras cadastradas                                |
| Usar outra carteira?                     | Um radio                          | Lista das carteiras cadastradas (primeiro no mobile)                         | Frame mobile                                                      |
| Provedores                               | 1º radio com três nomes           | WalletConnect, MetaMask, Coinbase                                            | Problema conhecido do layout                                      |
| Confirmar compra                         | Botão único                       | "Revisar compra" abre a revisão, que confirma                                | Revisão exigida no enunciado                                      |
| Conexão de carteira                      | Não desenhada                     | Estado + Conectar/Desconectar                                                | Exigida no enunciado                                              |
| Confirmação                              | Só o cartão                       | Cartão com header e footer; pendente e recusado no mesmo cartão              | Estados não desenhados                                            |
| Ver no Etherscan                         | Link                              | Link + aviso de transação simulada; nome por rede                            | Não aparentar sucesso real                                        |
| Gutter mobile                            | 24px                              | 24px (`container-page`)                                                      | —                                                                 |

## Testes

Os 12 cenários do enunciado estão no título dos testes (`[n]`), em Chromium desktop (1440) e
mobile (390), contra o build de produção.

- **Isolamento**: storage limpo e `reset` do db mock por teste; cenários, latência e eventos pelo
  `window.__mock`; as verificações leem a interface, as requisições e o estado final do mock.
- **Relógio** (`time.spec.ts`): vencimento de sessão, cotação e cupom com `page.clock`.
- **Entre telas e contas** (`integration.spec.ts`): percurso do visitante ao recibo, troca de conta com
  envio, recotação e fila em andamento.
- **axe** (`a11y.spec.ts`): WCAG 2.2 A/AA e boas práticas, sem exceções, incluindo estados de erro,
  diálogos e gavetas.
- **Regressão visual** (`visual.spec.ts`): container oficial do Playwright, até 60 pixels diferentes
  por tela. O limite é absoluto: um proporcional deixava passar a mudança de um botão inteiro.

## Lighthouse

Medianas em [`lighthouse/RESULTS.md`](lighthouse/RESULTS.md). Desktop e todas as categorias menos
Performance mobile atingem as metas. **Performance mobile fica em 76–77** (meta 90): LCP de ~4,6 s e TBT
de ~0,33 s. Nada é pintado antes de o MSW registrar o service worker, e os dois maiores chunks são o
principal (672 kB, 215 kB gzip) e o do MSW no browser (488 kB, 181 kB gzip), que também respondem por quase
todo o tempo de script. O MSW faz parte da entrega, por isso continua ativo na medição.

## Limitações conhecidas

- **Mock entre abas**: o banco é sincronizado por `storage`, mas a outra aba não recebe
  `nft.updated` nem `order.updated`; uma escrita assíncrona simultânea pode se perder.
- **Conexão da carteira**: o `POST /orders` simulado valida a carteira cadastrada, não a conexão;
  quem exige a conexão é a tela.
- **Uma compra por vez**: com envio sem resposta ou pedido pendente, `/pagamento` leva a essa
  tentativa. Não há descarte, porque o pedido pode existir e descartá-lo permitiria compra duplicada.
- **Merge com API fora do ar**: com 5xx em `/cart/merge`, o carrinho da conta mostra erro e nova
  tentativa; os itens ficam no dispositivo.
- **Fila de quantidades**: um refresh no meio da fila perde os cliques ainda não enviados.
- **Zoom**: 200% é coberto pela largura equivalente (720px), não pelo zoom do navegador.

## Decisões

- **big.js**: ETH trafega como string decimal; `number` perderia precisão.
- **Carrinho local + servidor**: o visitante guarda só referências; preço e total vêm sempre da API.
- **Merge com chave por lote**: um lote sem resposta é reenviado igual; itens novos vão em outro lote.
- **Evento mais antigo que o cache REST é descartado inteiro**: não altera a tela nem é anunciado.
- **E2E contra o build de produção**: testa o mesmo artefato do deploy, com os mocks da demonstração.
- **Baselines visuais em container**: cada sistema desenha o texto de um jeito.
