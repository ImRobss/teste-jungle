import { http } from 'msw'

import {
  apiPaths,
  COLLECTION_LABELS,
  COLLECTIONS,
  NETWORK_LABELS,
  NETWORKS,
  NftListQuerySchema,
  NftListResponseSchema,
  NftSchema,
  type NftListQuery,
} from '@/shared/contracts'
import { compare } from '@/shared/money'

import { db, toSummary } from '../db'
import { MockHttpError } from '../db/errors'
import type { DbNft } from '../fixtures/nfts'
import { scenarios } from '../scenarios'
import { api, json, param, withScenario } from './utils'

type Filter = (n: DbNft) => boolean

function filters(
  q: NftListQuery,
): Record<'text' | 'collection' | 'network' | 'price' | 'tab', Filter> {
  const text = q.q.toLowerCase()
  return {
    text: (n) => !text || n.name.toLowerCase().includes(text) || n.tokenId.includes(text),
    collection: (n) => !q.collections.length || q.collections.includes(n.collection),
    network: (n) => !q.networks.length || q.networks.includes(n.network),
    price: (n) =>
      (!q.minPrice || compare(n.price, q.minPrice) >= 0) &&
      (!q.maxPrice || compare(n.price, q.maxPrice) <= 0),
    tab: (n) => (q.tab === 'new' ? n.isNew : q.tab === 'trending' ? n.trendingScore >= 60 : true),
  }
}

function sortItems(items: DbNft[], sort: NftListQuery['sort']): DbNft[] {
  const copy = [...items]
  switch (sort) {
    case 'price-asc':
      return copy.sort((a, b) => compare(a.price, b.price) || a.name.localeCompare(b.name))
    case 'price-desc':
      return copy.sort((a, b) => compare(b.price, a.price) || a.name.localeCompare(b.name))
    case 'name':
      return copy.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    case 'recent':
      return copy.sort((a, b) => b.listedAt.localeCompare(a.listedAt))
  }
}

export const nftHandlers = [
  http.get(
    api(apiPaths.nfts),
    withScenario(({ request }) => {
      const parsed = NftListQuerySchema.safeParse(
        Object.fromEntries(new URL(request.url).searchParams),
      )
      if (!parsed.success) {
        throw new MockHttpError(400, 'VALIDATION', 'Parâmetros de busca inválidos.')
      }
      const q = parsed.data
      const all = scenarios.current().emptyCatalog ? [] : db.nfts()
      const f = filters(q)
      const base = all.filter((n) => f.text(n) && f.tab(n) && (!q.featured || n.featured))
      // Facet counts apply every filter except their own (combinable filters).
      const forCollections = base.filter((n) => f.network(n) && f.price(n))
      const forNetworks = base.filter((n) => f.collection(n) && f.price(n))
      const matched = base.filter((n) => f.collection(n) && f.network(n) && f.price(n))
      const sorted = sortItems(matched, q.sort)
      const start = (q.page - 1) * q.pageSize
      const prices = all.map((n) => n.price).sort(compare)

      return json(NftListResponseSchema, {
        items: sorted.slice(start, start + q.pageSize).map(toSummary),
        page: q.page,
        pageSize: q.pageSize,
        total: sorted.length,
        facets: {
          collections: COLLECTIONS.map((value) => ({
            value,
            label: COLLECTION_LABELS[value],
            count: forCollections.filter((n) => n.collection === value).length,
          })),
          networks: NETWORKS.map((value) => ({
            value,
            label: NETWORK_LABELS[value],
            count: forNetworks.filter((n) => n.network === value).length,
          })),
          priceRange: { min: prices[0] ?? '0', max: prices.at(-1) ?? '0' },
        },
      })
    }),
  ),

  http.get(
    api('/nfts/:id'),
    withScenario((info) => json(NftSchema, db.getNft(param(info, 'id')))),
  ),
]
