---
name: ui-screen
description: Use ao construir ou ajustar qualquer tela ou componente visual. Compara com os PNGs do Figma em docs/figma, aplica os tokens de docs/FIGMA.md, adapta shadcn/ui e garante responsividade (390/768/1440), skeletons e acessibilidade.
---

# Tela fiel ao Figma

## Antes de codar

1. Abra `docs/figma/<tela>-desktop.png` e `-mobile.png` (Read da imagem). Telas sem mobile (confirmação, perfil, carteiras): adapte seguindo o padrão das outras telas mobile.
2. Leia `docs/FIGMA.md`: tokens, tipografia, problemas conhecidos do layout e dados de conteúdo.
3. Liste as seções da tela e os componentes shadcn que vai usar (Dialog, Sheet, Select, RadioGroup, Slider, Tabs, Form, Skeleton, Sonner…).

## Regras visuais

- Só cores e tamanhos via tokens (CSS vars + Tailwind). Nada de hex solto em componente.
- Fonte única: Roboto Mono (self-hosted, `font-display: swap`).
- Container desktop de 1200px (padding lateral de 120px em 1440). No mobile, padding de 24px e tab bar inferior.
- Login/Cadastro são **modais** sobre a Início (Dialog com backdrop de 60%), mas cada um tem rota própria (`/login`, `/cadastro`) para permitir acesso direto e refresh.
- Corrija os "problemas conhecidos" do FIGMA.md e registre cada correção como desvio em ARCHITECTURE.md.
- Imagens: `<img>` com `width`/`height`, `srcset` 250/500 WebP, `loading="lazy"`, exceto o LCP (hero / imagem principal do detalhe), que usa `fetchpriority="high"` sem lazy.

## Skeletons

- Shimmer via CSS (`@keyframes`), desligado com `motion-reduce:animate-none`.
- Mesmas dimensões do conteúdo final (card, linha do carrinho, resumo, galeria do detalhe), para CLS ≈ 0.

## Acessibilidade (obrigatória)

- Hierarquia de headings, landmarks (`header`, `nav`, `main`, `footer`).
- Todo input com `<label>`; erro com `aria-invalid` + `aria-describedby` apontando para a mensagem.
- Foco visível (`focus-visible:ring`), ordem lógica, Dialog/Sheet com focus trap e retorno do foco (Radix já faz; não quebre).
- Botões só com ícone têm `aria-label`. `alt` descritivo nas imagens de NFT (`"<nome> — arte do NFT"`).
- Estados não dependem só de cor (badge "RARO", preço riscado com texto alternativo, erro com ícone + texto).
- Contraste ≥ 4.5:1 no texto. Se um token do Figma falhar, ajuste e documente.

## Verificação visual

1. `pnpm dev`, abra a rota nas larguras 390, 768 e 1440.
2. Tire um screenshot e compare com o PNG do Figma lado a lado. Ajuste espaçamentos e hierarquia.
3. Confira que não há overflow horizontal (`document.documentElement.scrollWidth <= innerWidth`) e que o zoom de 200% não esconde conteúdo.

## Checklist

- [ ] Desktop e mobile comparados com o PNG
- [ ] Só tokens; shadcn adaptado ao tema
- [ ] Skeleton com shimmer e reduced-motion, sem layout shift
- [ ] Labels, erros associados, foco, alt, aria-live onde há feedback
- [ ] Sem overflow em 390px
