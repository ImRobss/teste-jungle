---
name: api-contract
description: Use ao criar ou alterar qualquer endpoint REST, schema de contrato, fixture, handler MSW ou cenário de falha. Garante que contrato, mock, cliente e documentação andem juntos e que nenhum dado fictício vaze para fora de src/mocks.
---

# Contrato REST + mock MSW

A ordem é sempre esta: **contrato → mock → cliente → doc**. Nunca escreva o cliente antes do contrato existir.

## 1. Contrato (`src/shared/contracts/<recurso>.ts`)

- Schema zod de request **e** response; exporte os tipos com `z.infer`.
- ETH é `z.string().regex(/^\d+(\.\d{1,18})?$/)` (string decimal), **nunca** `z.number()`. Quantidade é `z.number().int().positive()`.
- Todo recurso mutável tem `version: z.number().int()` (necessário para conciliar com os eventos do socket).
- Erros usam o envelope comum `ApiError` (`{ code, message, fieldErrors? }`) de `src/shared/contracts/error.ts`. Códigos: `VALIDATION` 400/422, `UNAUTHENTICATED` 401, `FORBIDDEN` 403, `NOT_FOUND` 404, `CONFLICT` 409 (`AVAILABILITY`, `IDEMPOTENCY`, `EMAIL_TAKEN`…), `UNAVAILABLE` 503.
- Listagens paginadas: `{ items, page, pageSize, total }`.

## 2. Mock (`src/mocks/`)

- `db/`: estado em memória, persistido em localStorage, com `reset(scenario)`. A mutação passa **sempre** pelo db, e o db emite o evento de socket correspondente (`nft.updated`, `order.updated`).
- `handlers/<recurso>.ts`: valida a request com o **mesmo schema zod** e responde só com dados que passam no schema de response.
- Autenticação: leia o token do header, resolva o usuário no db e responda 401 se faltar ou expirar. Nunca devolva dados de outro usuário (403/404).
- Pedidos: `Idempotency-Key` obrigatória. Mesma chave + mesmo payload (hash) → mesmo pedido; mesma chave + payload diferente → 409 `IDEMPOTENCY`.
- Envolva todo handler com `withScenario()`, que aplica latência, offline (`HttpResponse.error()`), timeout e erro forçado conforme o cenário ativo.
- Novo cenário de falha → registre em `scenarios/index.ts` **e** documente no README (tabela de cenários).

## 3. Cliente (`src/features/<feature>/api.ts`)

- Use só `apiClient` de `src/shared/api`. Faça `Schema.parse(res.data)` na resposta (contrato tipado de ponta a ponta).
- Repasse o `signal` do React Query para o Axios (cancelamento de requisições obsoletas).
- Exporte `queryOptions(...)` usando as keys de `src/shared/query/keys.ts`.

## 4. Documentação

- Atualize a tabela de contratos em `ARCHITECTURE.md` (método, rota, request, response, erros).

## Checklist antes de terminar

- [ ] Schema de request/response existe e é usado no handler **e** no cliente
- [ ] Valores ETH são strings; recursos mutáveis têm `version`
- [ ] Handler cobre sucesso + os erros listados no contrato
- [ ] Nenhum import de `msw`/fixtures fora de `src/mocks` (o hook `guard-code` bloqueia)
- [ ] `pnpm typecheck` passa
- [ ] ARCHITECTURE.md atualizado
