---
name: query-feature
description: Use ao implementar consultas, mutations ou estado remoto de uma feature com TanStack Query/Router (catálogo, detalhe, favoritos, carrinho, checkout, perfil, carteiras). Define os padrões de query keys, search params, update otimista, invalidação e isolamento por usuário.
---

# Feature com TanStack Query + Router

## Estrutura

```
src/features/<feature>/
  api.ts         # funções axios + queryOptions/mutationOptions
  hooks.ts       # useXxx (useQuery/useMutation/useSuspenseQuery)
  components/    # UI pura, recebe dados por props quando possível
src/routes/...   # file-based; loader usa queryClient.ensureQueryData(options)
```

## Query keys (`src/shared/query/keys.ts`)

- **Toda** key de dado privado começa com `['user', userId, ...]` (favorites, cart, orders, profile, wallets). Sem isso, a troca de usuário vaza dados, o que é eliminatório.
- Keys públicas incluem **todos** os params: `['nfts', 'list', { q, collections, networks, priceMin, priceMax, sort, page }]`.
- Nunca escreva uma key literal fora desse arquivo.

## Search params (catálogo)

- Valide com `validateSearch` + zod na rota (`src/routes/index.tsx`). Defaults explícitos (`page: 1`, `sort: 'recent'`).
- Mudar filtro, busca ou ordenação → `navigate({ search: (s) => ({ ...s, <filtro>, page: 1 }) })`.
- Busca com debounce (300 ms) antes de navegar. `placeholderData: keepPreviousData` na listagem.

## Estados obrigatórios em toda tela com dados

loading (skeleton com as **mesmas dimensões** do conteúdo), vazio, erro com botão "Tentar novamente" (`refetch`), sucesso e refetch em background (indicador discreto, sem esconder o conteúdo).

## Mutations

- Depois do sucesso, invalide **só** as keys afetadas (documente o mapa mutation → keys em ARCHITECTURE.md).
- **Update otimista** (obrigatório em pelo menos um lugar; padrão: favoritos):
  ```ts
  onMutate: async (vars) => {
    await qc.cancelQueries({ queryKey })
    const prev = qc.getQueryData(queryKey)
    qc.setQueryData(queryKey, (old) => applyOptimistic(old, vars))
    return { prev }
  },
  onError: (_e, _v, ctx) => qc.setQueryData(queryKey, ctx?.prev),
  onSettled: () => qc.invalidateQueries({ queryKey }),
  ```
- Feedback acessível: toast do sonner (aria-live) no sucesso e na falha, com a falha explicando o que fazer.
- Desabilite o botão enquanto `isPending`. Em operações não idempotentes, nunca refaça a chamada automaticamente (`retry: 0` nas mutations).

## Dinheiro

Só use `src/shared/money` (big.js): `add`, `mul`, `formatEth`. O total final mostrado no carrinho e no checkout é **o que a cotação da API devolveu**, nunca uma soma feita no cliente.

## Rotas privadas

`beforeLoad` verifica a sessão (`ensureQueryData(sessionQuery)`). Sem sessão, faz `throw redirect({ to: '/login', search: { redirect: location.href } })`.

## Checklist

- [ ] Keys vindas de `keys.ts`; as privadas com `userId`
- [ ] Os 5 estados implementados, com skeleton sem layout shift
- [ ] Invalidação mínima e documentada
- [ ] Nenhum cálculo de dinheiro com `number`
- [ ] E2E da feature cobre sucesso + 1 falha (ver skill `e2e-test`)
