import { describe, expect, it } from 'vitest'

import type { Quote } from '@/shared/contracts'

import { diffQuotes } from './quote-diff'

const line: Quote['lines'][number] = {
  nftId: 'n',
  editionId: 'e',
  name: 'Ape',
  editionLabel: '1/10',
  quantity: 2,
  unitPrice: '1',
  lineTotal: '2',
  available: 5,
  nftVersion: 1,
}
const quote = (patch: Partial<Quote> = {}): Quote => ({
  quoteId: 'q',
  network: 'ethereum',
  lines: [line],
  issues: [],
  coupon: null,
  subtotal: '2',
  discount: '0',
  networkFee: '0.016',
  total: '2.016',
  expiresAt: '2026-12-02T00:00:00.000Z',
  ...patch,
})
const ids = (a: Quote, b: Quote) => diffQuotes(a, b).map((c) => c.id)

describe('diffQuotes', () => {
  it('ignores what does not change the order (id, expiry, spare stock, trailing zeros)', () => {
    const same = quote({
      quoteId: 'q2',
      expiresAt: '2026-12-03T00:00:00.000Z',
      lines: [{ ...line, unitPrice: '1.00', available: 4, nftVersion: 2 }],
    })
    expect(ids(quote(), same)).toEqual([])
  })

  it('reports price and total', () => {
    const dearer = quote({ lines: [{ ...line, unitPrice: '1.1' }], total: '2.216' })
    expect(ids(quote(), dearer)).toEqual(['n:e:price', 'total'])
  })

  it('reports quantity, stock, coupon, network and fee', () => {
    const changed = quote({
      lines: [{ ...line, quantity: 3 }],
      issues: [{ nftId: 'n', editionId: 'e', kind: 'unavailable', available: 0 }],
      coupon: { code: 'X', percentOff: 10 },
      network: 'polygon',
      networkFee: '0.002',
    })
    expect(ids(quote(), changed)).toEqual([
      'n:e:quantity',
      'n:e:available',
      'coupon',
      'network',
      'fee',
    ])
  })

  it('reports a line that no longer exists', () => {
    const gone = quote({
      lines: [],
      issues: [{ nftId: 'n', editionId: 'e', kind: 'not_found', available: 0 }],
    })
    expect(ids(quote(), gone)).toEqual(['n:e:quantity', 'n:e:available'])
  })
})
