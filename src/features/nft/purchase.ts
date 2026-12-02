import type { Edition, Nft } from '@/shared/contracts'

/** Max units of an edition in one order: its stock, capped by the NFT's per-order limit. */
export function editionLimit(nft: Pick<Nft, 'maxPerOrder'>, edition: Edition): number {
  return Math.min(edition.available, nft.maxPerOrder)
}

/**
 * The edition the collector picked, even if it sold out meanwhile (the screen explains it); before
 * any choice, the first one in stock.
 */
export function pickEdition(editions: readonly Edition[], chosenId: string | null): Edition | null {
  return (
    editions.find((e) => e.id === chosenId) ??
    editions.find((e) => e.available > 0) ??
    editions[0] ??
    null
  )
}

export function clampQuantity(quantity: number, limit: number): number {
  return Math.max(1, Math.min(quantity, limit))
}
