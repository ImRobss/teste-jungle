import { useEffect, useMemo } from 'react'
import { z } from 'zod'

import { EthSchema, type Quote } from '@/shared/contracts'
import { parseJson, useStored, writeStored } from '@/shared/lib/stored-value'
import { compare, formatEth } from '@/shared/money'
import { storageKeys } from '@/shared/query/keys'

import { lineKey } from './guest-cart'
import type { QuoteChange } from './quote-diff'

const SeenSchema = z.record(z.string(), EthSchema)

/** Price of each quoted line; `seen` keeps the older price of the lines that are still there. */
const pricesOf = (quote: Quote, seen: Record<string, string> = {}) =>
  Object.fromEntries(quote.lines.map((l) => [lineKey(l), seen[lineKey(l)] ?? l.unitPrice]))

/**
 * Prices this cart was last seen with, kept on the device: a change is reported even when it
 * happened while the user was elsewhere, and stays on screen until acknowledged.
 */
export function usePriceChanges(userId: string | null, quote: Quote | undefined) {
  const storageKey =
    userId === null ? storageKeys.guest('seen-prices') : storageKeys.user(userId, 'seen-prices')
  const raw = useStored(storageKey)
  const seen = useMemo(() => SeenSchema.safeParse(parseJson(raw)).data ?? {}, [raw])

  // Lines seen for the first time (and lines that left) have nothing to report.
  useEffect(() => {
    if (!quote) return
    const next = JSON.stringify(pricesOf(quote, seen))
    if (next !== raw) writeStored(storageKey, next)
  }, [quote, raw, seen, storageKey])

  const changes: QuoteChange[] = []
  for (const line of quote?.lines ?? []) {
    const before = seen[lineKey(line)]
    if (before === undefined || compare(before, line.unitPrice) === 0) continue
    changes.push({
      id: lineKey(line),
      label: `Preço de ${line.name} (${line.editionLabel})`,
      from: formatEth(before),
      to: formatEth(line.unitPrice),
    })
  }
  return {
    changes,
    acknowledge: () => {
      if (quote) writeStored(storageKey, JSON.stringify(pricesOf(quote)))
    },
  }
}
