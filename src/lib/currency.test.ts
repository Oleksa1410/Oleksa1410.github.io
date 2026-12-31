import { describe, expect, it } from 'vitest'
import { currencySymbol, formatCurrency, normalizeCurrency } from './currency'

describe('currency helpers', () => {
  it('normalizes unsupported values to the default currency', () => {
    expect(normalizeCurrency('USD')).toBe('USD')
    expect(normalizeCurrency('PLN')).toBe('PLN')
    expect(normalizeCurrency('GBP')).toBe('UAH')
    expect(normalizeCurrency(null)).toBe('UAH')
  })

  it('formats amounts with the selected currency', () => {
    expect(currencySymbol('EUR')).toBe('€')
    expect(formatCurrency(1200, 'USD')).toContain('$')
    expect(formatCurrency(1200, 'PLN')).toContain('zł')
    expect(formatCurrency(1200.5, 'EUR')).toContain('€')
  })

  it('keeps the existing UAH signs', () => {
    expect(formatCurrency(1200, 'UAH', { sign: 'always' })).toMatch(/^\+/)
    expect(formatCurrency(-1200, 'UAH')).toMatch(/^−/)
  })
})
