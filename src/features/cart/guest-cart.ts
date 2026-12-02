import { z } from 'zod'

import { LineRefSchema, type LineRef } from '@/shared/contracts'
import { storageKeys } from '@/shared/query/keys'

/**
 * Visitor cart: only references (NFT, edition, quantity) on this device, merged into the server
 * cart on login (phase 5). Prices never live here.
 */
export function readGuestCart(): LineRef[] {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKeys.guestCart) ?? '[]')
    const parsed = z.array(LineRefSchema).safeParse(raw)
    return parsed.success ? parsed.data : []
  } catch {
    return []
  }
}

/** Adds to the line of the same edition, or returns false if it would go above `limit`. */
export function addToGuestCart(line: LineRef, limit: number): boolean {
  const lines = readGuestCart()
  const same = (l: LineRef) => l.nftId === line.nftId && l.editionId === line.editionId
  const quantity = (lines.find(same)?.quantity ?? 0) + line.quantity
  if (quantity > limit) return false
  const next = lines.some(same)
    ? lines.map((l) => (same(l) ? { ...l, quantity } : l))
    : [...lines, line]
  try {
    localStorage.setItem(storageKeys.guestCart, JSON.stringify(next))
  } catch (cause) {
    throw new Error('Seu navegador não permitiu salvar o carrinho neste dispositivo.', { cause })
  }
  return true
}
