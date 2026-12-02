# Pendências

Registradas em 2026-12-02, com a `main` em `46e5205` (Fases 0–7).

## Erros a corrigir

- [ ] **"Verificar pedido" sem saída** (`src/features/checkout/components/checkout-page.tsx`, `submit.ts`):
      com 5xx permanente, o usuário só pode tentar de novo. É a única que trava a compra; começar por ela.
- [ ] **Pedido que nunca resolve prende `/pagamento`** (`checkout-page.tsx`): enquanto há pedido pendente,
      a página sempre leva a ele e não deixa comprar outra coisa.
- [ ] **Mock entre abas** (`followOtherTabs` em `src/mocks/db/index.ts`): não emite `nft.updated` nem
      `order.updated` na outra aba; uma escrita assíncrona (cadastro, senha) pode se perder se a outra aba
      salvar no meio; não confere `schema === 1`; registra um listener a cada `init`.
- [x] **Avatar aceita dois envios seguidos** (`src/features/profile/components/avatar-field.tsx`): uma
      resposta fora de ordem pode deixar a imagem antiga.
- [ ] **Toast no mobile** cobre o link do carrinho no header enquanto aparece.
- [x] **Carteira: reenvio após 409** (`src/features/wallets/hooks.ts`): antes do refetch terminar, usa a
      `version` antiga e recebe outro 409.
- [ ] **Quantidade no carrinho** (`src/features/cart/hooks.ts`): refresh no meio da fila perde os últimos
      cliques.
- [ ] **`POST /orders` não exige carteira conectada** no mock; só a interface trava.
- [ ] **`kurio:guest:merge`** guarda o `userId` fora do storage privado se o merge não terminar.

## Testes a reforçar

- [x] `e2e/account.spec.ts`: o segundo salvamento da carteira não prova que usou a versão nova.
- [x] `e2e/auth.spec.ts`: o teste de outra aba usa `goto` e não prova a limpeza do cache.
- [ ] Merge do carrinho: a reutilização da chave está provada com a API fora do ar (503), mas não com a
      resposta perdida depois de aplicada.
- [x] Fila de quantidades e troca de conta: corrigida, mas sem teste próprio.

## Ainda não executado

- [x] Regressão visual (início, detalhe, carrinho, pagamento).
- [x] axe nas telas principais.
- [x] Lighthouse (início e detalhe, mobile e desktop, 3 execuções) e relatórios.
- [ ] Zoom real de 200% (só a largura equivalente de 720px foi testada).
- [x] Fase 10: "Limitações conhecidas" e ADRs do `ARCHITECTURE.md`.
