import { describe, expect, it } from 'vitest'

import { add, compare, formatEth, isEthAmount, isZero, sub, sum, times, toBig } from './index'

describe('money', () => {
  it('adds without float drift', () => {
    expect(add('0.1', '0.2')).toBe('0.3')
    expect(sum(['1.19', '1.39', '3.58', '1.98'])).toBe('8.14')
  })

  it('keeps wei precision', () => {
    expect(add('0.000000000000000001', '1')).toBe('1.000000000000000001')
  })

  it('subtracts and multiplies by integer quantity', () => {
    expect(sub('8.936', '0.016')).toBe('8.92')
    expect(times('1.79', 2)).toBe('3.58')
    expect(() => times('1', 1.5)).toThrow(RangeError)
    expect(() => times('1', -1)).toThrow(RangeError)
  })

  it('compares and detects zero', () => {
    expect(compare('0.45', '0.52')).toBe(-1)
    expect(compare('1.0', '1')).toBe(0)
    expect(isZero('0.000')).toBe(true)
  })

  it('rejects non-decimal strings', () => {
    for (const bad of ['', '1,5', '1e3', ' 1', 'abc', '.5', '1.']) {
      expect(isEthAmount(bad)).toBe(false)
      expect(() => toBig(bad)).toThrow(TypeError)
    }
    expect(isEthAmount(1.5)).toBe(false)
  })

  it('formats like the Figma labels', () => {
    expect(formatEth('1.19')).toBe('1.19 ETH')
    expect(formatEth('8.9360')).toBe('8.936 ETH')
    expect(formatEth('2')).toBe('2.00 ETH')
    expect(formatEth('0.016')).toBe('0.016 ETH')
    expect(formatEth('1.2345675', { maxDecimals: 6 })).toBe('1.234568 ETH')
    expect(formatEth('12.3', { unit: false })).toBe('12.30')
    expect(formatEth('-0.0000001')).toBe('0.00 ETH')
  })
})

describe('money percent helpers', () => {
  it('computes rounded percentages and floors at zero', async () => {
    const { percentOf, subFloor } = await import('./index')
    expect(percentOf('26.83', 10)).toBe('2.683')
    expect(percentOf('0.0000001', 10)).toBe('0')
    expect(subFloor('1', '2')).toBe('0')
    expect(subFloor('2', '0.5')).toBe('1.5')
  })
})
