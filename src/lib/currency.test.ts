import { describe, expect, it } from 'vitest'
import {
  CURRENCY_CODES,
  EQUIVALENT_CURRENCIES,
  currencySymbol,
  formatCurrency,
  normalizeCurrency,
} from './currency'
import { formatMoney } from './format'

describe('currency helpers', () => {
  it('keeps zloty as the main currency and Ukrainian hryvnia last', () => {
    expect(CURRENCY_CODES).toEqual(['PLN', 'EUR', 'USD', 'UAH'])
    expect(EQUIVALENT_CURRENCIES).toEqual(['PLN', 'EUR', 'USD', 'UAH'])
    expect(formatMoney(1200)).toContain('zł')
  })

  it('normalizes unsupported values to the default currency', () => {
    expect(normalizeCurrency('USD')).toBe('USD')
    expect(normalizeCurrency('PLN')).toBe('PLN')
    expect(normalizeCurrency('GBP')).toBe('PLN')
    expect(normalizeCurrency(null)).toBe('PLN')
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
