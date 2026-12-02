import { describe, expect, it } from 'vitest'

import { parseSearch, stringifySearch } from '@/app/search-params'

import { toListParams, validateCatalogSearch, withFilter } from './search'

const read = (url: string) => validateCatalogSearch(parseSearch(url))

describe('catalog search params', () => {
  it('round-trips through the URL keeping ETH as a decimal string', () => {
    const search = read(
      '?q=ape&collections=musica,jogos&minPrice=0.10&maxPrice=12.30&sort=name&page=2',
    )
    expect(search).toEqual({
      q: 'ape',
      collections: ['musica', 'jogos'],
      minPrice: '0.10',
      maxPrice: '12.30',
      sort: 'name',
      page: 2,
    })
    expect(read(stringifySearch({ ...search }))).toEqual(search)
  })

  it('falls back to defaults on invalid values', () => {
    const search = read('?collections=nope&minPrice=abc&tab=x&sort=y&page=-3&q=%20')
    expect(search).toEqual({})
    expect(toListParams(search)).toMatchObject({ q: '', tab: 'all', sort: 'recent', page: 1 })
  })

  it('drops an inverted price range (compared as decimals, not text)', () => {
    expect(read('?minPrice=10&maxPrice=9&q=ape')).toEqual({ q: 'ape' })
    expect(read('?minPrice=9&maxPrice=10')).toEqual({ minPrice: '9', maxPrice: '10' })
  })

  it('restarts the pagination when a filter changes', () => {
    expect(withFilter(read('?page=3&q=ape'), { networks: ['solana'] })).toEqual({
      q: 'ape',
      networks: ['solana'],
      page: undefined,
    })
  })
})
