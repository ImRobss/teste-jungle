# Figma: dados extraídos

Arquivo: https://www.figma.com/design/Ff0SksUi7UFtPWUO8kyNtw/Frontend-Challenge
Página: **Marketplace de NFTs GreenMint**. Marca na UI: **KURIO**. Os textos estão em PT-BR e os nomes das camadas em inglês.
Acesso: o arquivo está numa equipe "locked" (somente leitura) e o **Dev Mode não está disponível**. Os valores abaixo vieram do painel Properties/inspect.

## Frames

| Desktop (1440px)       | Mobile (414px)   |
| ---------------------- | ---------------- |
| Início                 | Início           |
| Detalhes do NFT        | Detalhes do NFT  |
| Carrinho de NFTs       | Carrinho de NFTs |
| Pagamento              | Pagamento        |
| Confirmação de Pedido  | — (adaptar)      |
| Login                  | Login            |
| Cadastro               | Cadastro         |
| Perfil do Colecionador | — (adaptar)      |
| Carteiras              | — (adaptar)      |

### Layout base

- **Desktop / Início**: largura 1440, fluxo vertical, padding 24 / 120 / 24 / 120 (t/r/b/l), gap entre seções **96px**, fundo `Color/Ink`
  - Seções: `Top` (Header With Divider) → `Hero` → `Products` (sidebar de filtros + grid) → `Promos` → `Blog` → `Footer`
  - Hero: título "SEJA DONO DO FUTURO DA ARTE DIGITAL" (600×140, Display/43 Bold), eyebrow "Bem-vindo à Kurio" e subtítulo
  - Menu do header: Início, Mercado, Criadores, Aprenda
  - Card do grid: imagem 250×250 com raio 15px
- **Mobile / Início**: 414×896, raio 40 (moldura do device, ignorar), padding 40 / 24 / – / 24, gap **16px**. Outros frames mobile variam (ex.: Cadastro: padding 80/28/24/28, gap 40)
- Container de conteúdo no desktop: 1440 − 2×120 = **1200px**

## Tipografia

**Fonte única: Roboto Mono** (variável `font/family`). Pesos usados: 300, 400, 500, 700.

Escala principal (tamanho / line-height em px):

| Estilo     | Valores                                                                     |
| ---------- | --------------------------------------------------------------------------- |
| Display    | 43 Bold / 70 · 32 Bold                                                      |
| Heading    | 28 Bold · 26 Bold / 32 · 24 Bold                                            |
| Title      | 23 Bold · 22 Bold/Regular · 21 Regular · 20 Regular/Medium/Bold             |
| Body Large | 19 Bold · 18 Light/Regular/Medium/Bold (lh 16/24) · 17 · 16 (lh auto/16/20) |
| Body       | 15 (lh 15/16/40/45) · 14 Regular/Medium/Bold (lh 16/20/22/24/30)            |
| Caption    | 13 (lh 16/22) · 12 Regular/Bold (lh 16/18)                                  |
| Tiny       | 11 Medium · 10 Medium · 9 Bold                                              |

> O arquivo tem ~60 variações. Para o Tailwind, consolide em: `display` 43/70, `display-sm` 32, `h1` 28, `h2` 24, `h3` 20, `lg` 18/24, `base` 16/20, `sm` 14/20, `xs` 12/16, `2xs` 10. Registre a consolidação como desvio no ARCHITECTURE.md.

## Cores

```css
:root {
  /* Color */
  --primary: #d28a4c;
  --primary-light: #dd9a5f;
  --primary-dark: #c47b3e;
  --amber: #e3a44e;
  --foreground: #f5f1eb;
  --background-elevated: #fbfbfb;
  --white: #ffffff;
  --black: #000000;
  --secondary: #b39463;
  --surface-card: #241612;
  --surface-raised: #2f1d15;
  --ink: #140d0a; /* fundo da página */
  --surface-dark: #38220f;
  --border: #3f2319;
  --border-soft: #55321f;
  --gray-light: #ededed;
  --success: #00a66c;
  --error: #ed1b2e;

  /* Text */
  --text-primary: #f7f3ec;
  --text-secondary: #cfb28c;
  --text-accent: #e89b55;
  --text-coral: #f0805f;

  /* Logos (botões sociais) */
  --logo-orange: #ff641a;
  --logo-facebook: #3b5999;
  --logo-google-blue: #4086f4;
  --logo-google-green: #59c36a;
  --logo-google-yellow: #ffda2d;
  --logo-blue: #4175df;
  --logo-light-blue: #03a9f4;
  --logo-indigo: #283593;
}
```

Mapeamento sugerido para o shadcn: `background` = ink, `foreground` = foreground, `card` = surface-card, `popover` = surface-raised, `primary` = primary (texto do botão em ink), `secondary` = surface-dark, `muted-foreground` = text-secondary, `border`/`input` = border, `ring` = primary-light, `destructive` = error.

⚠️ **Contraste**: confira `text-secondary` (#CFB28C) e `secondary` (#B39463) sobre `ink` e `surface-card`, e o texto escuro sobre `primary`. Ajuste se ficar abaixo de 4.5:1 e documente (a meta é A11y ≥ 95).

## Problemas conhecidos do layout (comentários de outros candidatos no arquivo)

Use como "desvios do Figma" no ARCHITECTURE.md:

- Grid de produtos: os frames 230 e 231 são inconsistentes; **use o frame 206 como card padrão**
- Pagamento: no mobile, o primeiro radio de Carteira e Rede é **WalletConnect**; siga o mesmo no desktop
- Card com nome e valor do NFT mal ajustados
- 3 retângulos sem finalidade (30, 31, 32) e círculos decorativos mal posicionados: ignorar
- Espaçamento vertical desigual entre as fileiras de cards e a 1ª coluna desalinhada com o título "Coleções" e os filtros: normalizar
- Menu central do header desalinhado com o logo KURIO: centralizar verticalmente
- Modal "Criar conta" sem overlay: adicionar backdrop preto a ~60%
- Ação de copiar texto inconsistente com o design
- Imagens vazando do container e margens não uniformes em alguns blocos

## Referência visual (PNG 1x)

Em `docs/figma/`: `inicio`, `detalhe`, `carrinho`, `pagamento`, `login`, `cadastro` (`-desktop` e `-mobile`), mais `confirmacao-desktop`, `perfil-desktop` e `carteiras-desktop`.
Os frames mobile têm altura fixa (414×896) e mostram só a primeira dobra; o restante da tela segue o desktop.
No mobile, a navegação é uma **tab bar inferior** (Início, Favoritos, botão central de scan, Carrinho, Perfil) e a busca fica no topo com um botão de filtros.

## Assets (já exportados)

`public/assets/nfts/`: o layout inteiro usa **só 4 artes**, repetidas com nomes diferentes:

| Arquivo          | Arte                                 | Exemplos de nome no layout                            |
| ---------------- | ------------------------------------ | ----------------------------------------------------- |
| `ape-varsity`    | macaco marrom, óculos, jaqueta verde | Emerald Ape #042, Neon Vessel #552, Golden Beat #207  |
| `ape-bucket-hat` | gorila cinza, chapéu e moletom roxo  | Sage Nomad #009, Cosmic Bloom #118, Violet Nomad #314 |
| `ape-turtleneck` | macaco preto, gola alta e blazer     | Ivory Baron #088                                      |
| `ape-headphones` | macaco laranja, fones verdes         | Golden Frequency #071, Golden Signal #160             |

Cada arte tem PNG original (500×500, export 2x), `-500.webp` (~30 KB) e `-250.webp` (~8 KB). Use os WebP com `srcset` e os PNG só como fonte.
As fixtures do catálogo (40+ NFTs) reutilizam essas 4 artes, com variação de nome, preço, coleção e rede. Documente isso como decisão. A URL da imagem vem sempre da resposta da API mock (`imageUrl`), nunca fixa no componente.

Não há outros bitmaps no layout:

- **Logo KURIO**: texto em Roboto Mono bold, não é imagem
- **Ícones de UI**: pacote **Iconly (Curved)** no Figma. Use `react-iconly` ou equivalentes do `lucide-react` (o lucide já vem com o shadcn) e registre a troca como desvio
- **Google / Facebook** (login social) e **Facebook, Instagram, Twitter/X, LinkedIn, YouTube** (footer): use `simple-icons` ou SVGs inline com as cores `Logo/*`
- **Carteiras** (MetaMask, WalletConnect, Coinbase): aparecem só como **texto** em chips, sem logo
- **Avatar do perfil**: placeholder com ícone, sem imagem

## Dados de conteúdo vistos nos frames (úteis para as fixtures)

- **Coleções (filtro)**: Arte digital (33), Fotografia (12), Música (65), Arte 3D (39), Colecionáveis (23), Generativa (17), Jogos (19), Assinaturas (13), Utilidade (18)
- **Rede (filtro)**: Ethereum (119), Polygon (78), Solana (86)
- **Faixa de preço**: slider de dois pontos, 0,02 a 12,30 ETH, com botão "Aplicar"
- **Ordenar por**: "Listados recentemente" (default)
- **Card**: imagem, nome + `#id`, preço em ETH, badge "RARO", preço riscado (promoção), ações no hover (carrinho, favoritar, ver)
- **Abas no mobile**: Todos os NFTs / Novos lançamentos / Em alta
- **Login e Cadastro são modais** sobre a Início, com abas "Entrar | Criar conta". Cadastro: nome de usuário, e-mail, senha, confirmar senha + Google/Facebook. Falta o backdrop no design
- **Pagamento**: nome de exibição, nome de usuário, rede, nome do perfil, endereço 0x da carteira, ENS/carteira secundária (opcional), tipo de carteira, código de indicação, e-mail, nome ENS (`.eth`), "usar outra carteira?", observação (opcional). Resumo: itens com quantidade, cupom ("Tem um código promocional?"), subtotal, desconto do lançamento, taxa de rede ("Taxa estimada"), total, carteira e rede (radio), botão "Confirmar compra"
- **Footer**: 3 destaques (Segurança da carteira, Criadores em destaque, Alertas de lançamentos), newsletter, contato, links (Meu perfil, Central de ajuda, Coleções), redes sociais, "Carteiras compatíveis". Esses links ficam fora do escopo e devem ter comportamento coerente
