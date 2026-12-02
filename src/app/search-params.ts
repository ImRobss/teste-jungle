/**
 * Flat, readable search params (`?collections=musica,jogos&minPrice=0.10`). The router default
 * JSON-parses values, which would turn ETH amounts into numbers; here everything stays a string
 * and each route's `validateSearch` gives it a type.
 */
export function parseSearch(searchStr: string): Record<string, string> {
  return Object.fromEntries(new URLSearchParams(searchStr))
}

export function stringifySearch(search: Record<string, unknown>): string {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(search)) {
    if (Array.isArray(value)) {
      if (value.length) sp.set(key, value.join(','))
    } else if (typeof value === 'string') {
      if (value) sp.set(key, value)
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      sp.set(key, String(value))
    }
  }
  const out = sp.toString().replaceAll('%2C', ',')
  return out ? `?${out}` : ''
}
