import { delay, http } from 'msw'

import {
  AddCartItemRequestSchema,
  apiPaths,
  CartSchema,
  CreateOrderRequestSchema,
  FavoritesResponseSchema,
  FavoriteToggleResponseSchema,
  IDEMPOTENCY_HEADER,
  MergeCartRequestSchema,
  MergeCartResponseSchema,
  OrderSchema,
  QuoteRequestSchema,
  QuoteSchema,
  UpdateCartItemRequestSchema,
} from '@/shared/contracts'
import { percentOf, add } from '@/shared/money'

import { db } from '../db'
import { MockHttpError } from '../db/errors'
import { canonicalJson, sha256 } from '../lib/crypto'
import { scenarios } from '../scenarios'
import { api, body, json, optionalUser, param, requireUser, withScenario } from './utils'

export const favoriteHandlers = [
  http.get(
    api(apiPaths.favorites),
    withScenario(({ request }) => {
      const { user } = requireUser(request)
      return json(FavoritesResponseSchema, db.favorites(user.id))
    }),
  ),
  http.post(
    api('/favorites/:nftId'),
    withScenario((info) => {
      const { user } = requireUser(info.request)
      return json(FavoriteToggleResponseSchema, db.setFavorite(user.id, param(info, 'nftId'), true))
    }),
  ),
  http.delete(
    api('/favorites/:nftId'),
    withScenario((info) => {
      const { user } = requireUser(info.request)
      return json(
        FavoriteToggleResponseSchema,
        db.setFavorite(user.id, param(info, 'nftId'), false),
      )
    }),
  ),
]

export const cartHandlers = [
  http.get(
    api(apiPaths.cart),
    withScenario(({ request }) => json(CartSchema, db.cart(requireUser(request).user.id))),
  ),
  http.post(
    api(apiPaths.cartItems),
    withScenario(async ({ request }) => {
      const { user } = requireUser(request)
      const input = await body(request, AddCartItemRequestSchema)
      return json(CartSchema, db.addCartItem(user.id, input), 201)
    }),
  ),
  http.patch(
    api('/cart/items/:id'),
    withScenario(async (info) => {
      const { user } = requireUser(info.request)
      const input = await body(info.request, UpdateCartItemRequestSchema)
      return json(CartSchema, db.updateCartItem(user.id, param(info, 'id'), input.quantity))
    }),
  ),
  http.delete(
    api('/cart/items/:id'),
    withScenario((info) => {
      const { user } = requireUser(info.request)
      return json(CartSchema, db.removeCartItem(user.id, param(info, 'id')))
    }),
  ),
  http.post(
    api(apiPaths.cartMerge),
    withScenario(async ({ request }) => {
      const { user } = requireUser(request)
      const input = await body(request, MergeCartRequestSchema)
      return json(
        MergeCartResponseSchema,
        db.mergeCart(user.id, input.items, request.headers.get(IDEMPOTENCY_HEADER)),
      )
    }),
  ),
]

export const quoteHandlers = [
  http.post(
    api(apiPaths.quote),
    withScenario(async ({ request }) => {
      const user = optionalUser(request)
      const input = await body(request, QuoteRequestSchema)
      return json(
        QuoteSchema,
        db.createQuote(
          { items: input.items, couponCode: input.couponCode ?? null, network: input.network },
          user?.id ?? null,
        ),
      )
    }),
  ),
]

export const orderHandlers = [
  http.post(
    api(apiPaths.orders),
    withScenario(async ({ request }) => {
      const { user } = requireUser(request)
      const key = request.headers.get(IDEMPOTENCY_HEADER)?.trim()
      if (!key || key.length < 8 || key.length > 128) {
        throw new MockHttpError(400, 'VALIDATION', `Header ${IDEMPOTENCY_HEADER} é obrigatório.`)
      }
      const input = await body(request, CreateOrderRequestSchema)
      const payloadHash = await sha256(canonicalJson(input))

      // Scenario: price/stock changes right before validation (emits nft.updated via the db).
      const alreadyCreated = db.orders().some((o) => o.idempotencyKey === key)
      const trigger = alreadyCreated ? null : scenarios.takeCheckoutTrigger()
      if (trigger) {
        const quoteLine = db.snapshot().quotes[input.quoteId]?.quote.lines[0]
        if (quoteLine) {
          const nft = db.getNft(quoteLine.nftId)
          if (trigger === 'price-changed') {
            db.updateNft(nft.id, { price: add(nft.price, percentOf(nft.price, 10, 2)) })
          } else {
            db.updateNft(nft.id, { editions: [{ id: quoteLine.editionId, available: 0 }] })
          }
        }
      }

      const { order, replayed } = db.createOrder({
        userId: user.id,
        key,
        payloadHash,
        body: input,
        outcome: scenarios.payment(),
      })

      // Scenario: the order exists, but the response is lost (client must retry with the same key).
      if (!replayed && scenarios.current().orderTimeoutOnce && db.markTimedOut(key)) {
        await delay('infinite')
      }
      return json(OrderSchema, order, replayed ? 200 : 201)
    }),
  ),
  http.get(
    api('/orders/:id'),
    withScenario((info) => {
      const { user } = requireUser(info.request)
      return json(OrderSchema, db.getOrder(user.id, param(info, 'id')))
    }),
  ),
]
