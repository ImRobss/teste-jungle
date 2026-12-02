import { useMemo } from 'react'
import { z } from 'zod'

import { clampQuantity } from '@/features/nft/purchase'
import { LineRefSchema, type LineRef } from '@/shared/contracts'
import { parseJson, readStored, useStored, writeStored } from '@/shared/lib/stored-value'
import { storageKeys } from '@/shared/query/keys'

/**
 * Visitor cart: only references (NFT, edition, quantity) on this device, merged into the server
 * cart on login (api.ts). Prices never live here.
 */
const LinesSchema = z.array(LineRefSchema)

function parse(raw: string | null): LineRef[] {
  const parsed = LinesSchema.safeParse(parseJson(raw))
  return parsed.success ? parsed.data : []
}

export const lineKey = (l: Pick<LineRef, 'nftId' | 'editionId'>) => `${l.nftId}:${l.editionId}`

export const readGuestCart = () => parse(readStored(storageKeys.guestCart))

export function useGuestCart(): LineRef[] {
  const raw = useStored(storageKeys.guestCart)
  return useMemo(() => parse(raw), [raw])
}

export function writeGuestCart(lines: LineRef[]) {
  if (!writeStored(storageKeys.guestCart, lines.length ? JSON.stringify(lines) : null)) {
    throw new Error('Seu navegador não permitiu salvar o carrinho neste dispositivo.')
  }
}

/** Adds to the line of the same edition, or returns false if it would go above `limit`. */
export function addToGuestCart(line: LineRef, limit: number): boolean {
  const lines = readGuestCart()
  const same = (l: LineRef) => lineKey(l) === lineKey(line)
  const quantity = (lines.find(same)?.quantity ?? 0) + line.quantity
  if (quantity > limit) return false
  writeGuestCart(
    lines.some(same) ? lines.map((l) => (same(l) ? { ...l, quantity } : l)) : [...lines, line],
  )
  return true
}

export function stepGuestQuantity(key: string, delta: number, limit: number) {
  writeGuestCart(
    readGuestCart().map((l) =>
      lineKey(l) === key ? { ...l, quantity: clampQuantity(l.quantity + delta, limit) } : l,
    ),
  )
}

export function removeFromGuestCart(key: string) {
  writeGuestCart(readGuestCart().filter((l) => lineKey(l) !== key))
}
