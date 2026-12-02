import Big from 'big.js'

/**
 * ETH travels as a **decimal string** end to end (API ⇄ cache ⇄ UI). Arithmetic and
 * formatting go through big.js here; never `number`, `parseFloat` or `toFixed` on a
 * float. Final checkout totals come from the API quote; these helpers exist for
 * display, per-line subtotals and diffs ("era 0.45 → agora 0.52").
 */
export type EthAmount = string

// Strict: optional minus, digits, optional fraction. No exponent, no comma, no spaces.
const DECIMAL_RE = /^-?\d+(\.\d+)?$/

// Local constructor so global Big settings are never mutated by other modules.
const B = Big()
B.DP = 18 // wei precision
B.RM = Big.roundHalfUp
B.NE = -30 // keep toString() out of exponent notation for any realistic amount
B.PE = 40

export function isEthAmount(value: unknown): value is EthAmount {
  return typeof value === 'string' && DECIMAL_RE.test(value)
}

export function toBig(value: EthAmount): Big {
  if (!isEthAmount(value)) {
    throw new TypeError(`Invalid ETH amount: ${JSON.stringify(value)}`)
  }
  return new B(value)
}

const out = (b: Big): EthAmount => b.toString()

export function add(a: EthAmount, b: EthAmount): EthAmount {
  return out(toBig(a).plus(toBig(b)))
}

export function sub(a: EthAmount, b: EthAmount): EthAmount {
  return out(toBig(a).minus(toBig(b)))
}

/** Unit price × integer quantity. */
export function times(price: EthAmount, quantity: number): EthAmount {
  if (!Number.isSafeInteger(quantity) || quantity < 0) {
    throw new RangeError(`Quantity must be a non-negative integer, got ${quantity}`)
  }
  return out(toBig(price).times(quantity))
}

export function sum(values: readonly EthAmount[]): EthAmount {
  return out(values.reduce((acc, v) => acc.plus(toBig(v)), new B(0)))
}

/** -1, 0 or 1. */
export function compare(a: EthAmount, b: EthAmount): -1 | 0 | 1 {
  return toBig(a).cmp(toBig(b))
}

export function isZero(value: EthAmount): boolean {
  return toBig(value).eq(0)
}

interface FormatOptions {
  /** Minimum fraction digits (default 2: "1.10"). */
  minDecimals?: number
  /** Maximum fraction digits, rounded half-up (default 6). */
  maxDecimals?: number
  /** Append the " ETH" unit (default true). */
  unit?: boolean
}

/**
 * "1.19" → "1.19 ETH", "8.9360" → "8.936 ETH", "2" → "2.00 ETH".
 * Uses "." as decimal separator, as in the Figma price labels (registered in ARCHITECTURE.md).
 */
export function formatEth(value: EthAmount, options: FormatOptions = {}): string {
  const { minDecimals = 2, maxDecimals = 6, unit = true } = options
  const fixed = toBig(value).round(maxDecimals, Big.roundHalfUp).toFixed(maxDecimals)
  const [int = '0', frac = ''] = fixed.split('.')
  let trimmed = frac.replace(/0+$/, '')
  if (trimmed.length < minDecimals) trimmed = trimmed.padEnd(minDecimals, '0')
  const text = trimmed ? `${int}.${trimmed}` : int
  const normalized = text === '-0' || /^-0(\.0+)?$/.test(text) ? text.slice(1) : text
  return unit ? `${normalized} ETH` : normalized
}

/** `pct`% of `value`, rounded half-up to `dp` decimals (default 6). */
export function percentOf(value: EthAmount, pct: number, dp = 6): EthAmount {
  return out(toBig(value).times(pct).div(100).round(dp, Big.roundHalfUp))
}

/**
 * Whole hundredths of ETH, for range sliders (which need integer positions). `mode` widens the
 * range so no price is left out: floor for the minimum, ceil for the maximum.
 */
export function toHundredths(value: EthAmount, mode: 'floor' | 'ceil'): number {
  return toBig(value)
    .times(100)
    .round(0, mode === 'floor' ? Big.roundDown : Big.roundUp)
    .toNumber()
}

/** 1230 → "12.3". Inverse of `toHundredths`. */
export function fromHundredths(hundredths: number): EthAmount {
  return out(new B(hundredths).div(100))
}

/** max(a - b, 0) */
export function subFloor(a: EthAmount, b: EthAmount): EthAmount {
  const r = toBig(a).minus(toBig(b))
  return out(r.lt(0) ? new B(0) : r)
}
