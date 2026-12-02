---
name: realtime-event
description: Use ao criar, consumir ou testar eventos Socket.IO (nft.updated, order.updated), reconexão ou reconciliação com REST. Garante que eventos passem pelo socket.io-client via MSW, sejam idempotentes e versionados, e nunca vazem entre sessões.
---

# Eventos em tempo real (Socket.IO via MSW)

## Regra que elimina o candidato

Evento simulado **direto na UI** (chamar setter, callback ou `setQueryData` a partir de botão/dev panel sem passar pelo socket) é eliminatório. O fluxo é sempre:

```
mock db muda → src/mocks/socket emite → socket.io-client → src/shared/realtime → cache do Query → UI
```

## Payload (`src/shared/contracts/events.ts`)

```ts
{ eventId: string, type: 'nft.updated' | 'order.updated',
  resource: { type: 'nft' | 'order', id: string }, version: number,
  userId?: string, // obrigatório em order.updated
  data: {...} }
```

## Cliente (`src/shared/realtime/`)

- Um socket só: `io(url, { transports: ['websocket'], auth: { token } })`. Crie no login e use `socket.disconnect()` no logout ou na troca de usuário (junto com `queryClient.clear()`).
- **Dedupe**: guarde os `eventId` vistos (Set com limite, ex.: 500) e ignore repetidos.
- **Versão**: só aplique se `event.version > versãoNoCache(resource)`. Nunca regrida.
- **Isolamento**: descarte o `order.updated` cujo `userId` ≠ usuário da sessão atual.
- Aplicação no cache: `setQueryData` em detalhe e item de listagem/carrinho (com checagem de versão) **e** `invalidateQueries` na cotação (`quote`) quando o NFT está no carrinho.
- `socket.on('connect')` depois de uma reconexão: `invalidateQueries` das keys ativas (nfts, cart, quote, pedido pendente) para reconciliar com o REST.
- Todo `socket.on` tem o seu `socket.off` no cleanup do `useEffect`.
- Feedback: região `aria-live="polite"` anuncia "O preço de X mudou para Y ETH" e o carrinho mostra um aviso visual (não só por cor).

## Mock (`src/mocks/socket/`)

- `@mswjs/socket.io-binding` sobre `ws.link(...)` do MSW. Valide o token do handshake e mantenha uma sala por usuário.
- `db.updateNft(id, patch)` incrementa a `version`, persiste e emite `nft.updated` para todos.
- `db.advanceOrder(id, 'confirmed' | 'rejected')` emite `order.updated` só para o dono.
- Controles para testes/dev (`window.__mock`): `updateNft`, `emitDuplicate(eventId)`, `emitStale(resourceId)`, `dropConnection()`, `restoreConnection()`, `setOrderOutcome('confirm' | 'reject' | 'hang')`.

## Checkout × cotação desatualizada

O checkout guarda o `quoteId`/versão confirmado. Se chegar `nft.updated` de um item, a cotação fica marcada como obsoleta e o botão "Confirmar compra" exige uma nova revisão (mostre o diff de preço). O servidor mock também recusa (409) um pedido com cotação vencida.

## Checklist

- [ ] Evento chega pelo socket.io-client (teste E2E dispara via `window.__mock`)
- [ ] Duplicado e evento antigo não mudam a UI (teste)
- [ ] Reconexão reconcilia via REST (teste com `dropConnection`/`restoreConnection`)
- [ ] Logout desconecta e evento da sessão anterior é ignorado
- [ ] Listeners removidos no unmount
