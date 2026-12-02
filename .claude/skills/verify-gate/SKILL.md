---
name: verify-gate
description: Use antes de todo commit, ao terminar uma etapa do plano ou quando o usuário pedir para verificar/validar. Roda o portão de qualidade completo (tipos, lint, build, E2E) e confere os itens eliminatórios do desafio.
---

# Portão de qualidade

Rode na ordem e **pare no primeiro erro**: corrija e recomece desse passo.

1. `pnpm typecheck`
2. `pnpm lint`
3. `pnpm build` (o build de produção precisa subir com `VITE_ENABLE_MOCKS=true`)
4. `pnpm test:e2e` (ou só os specs da feature durante o desenvolvimento: `pnpm exec playwright test e2e/<arquivo>`)
5. Se mexeu em UI: `pnpm test:e2e --grep @visual` e confira os diffs. **Não atualize baseline sem perguntar ao usuário.**

## Varredura dos eliminatórios (rápida, via Grep)

- [ ] Nenhum `msw`/`@faker-js`/fixture importado fora de `src/mocks`
- [ ] Nenhum `fetch(` em `src/` fora de `src/mocks`
- [ ] Nenhum `window.__mock` em `src/` fora de `src/mocks`
- [ ] Toda `queryKey` privada vem de `src/shared/query/keys.ts` com `userId`
- [ ] A tela de confirmação só renderiza com pedido `status === 'confirmed'` vindo da API
- [ ] O logout chama `queryClient.clear()` e `socket.disconnect()`

## Relatório

Termine com um resumo honesto: o que passou, o que falhou (com a saída) e o que não foi verificado. Nunca diga "tudo passou" sem ter rodado.
