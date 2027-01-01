import { describe, expect, it } from 'vitest'
import {
  convertCurrency,
  equivalentTotals,
  isRatesFresh,
  parseNbpRates,
} from './exchangeRates'

const rates = { UAH: 0.1, USD: 2, EUR: 4, PLN: 1 }

describe('NBP exchange rates', () => {
  it('parses the NBP table into PLN-based rates', () => {
    const parsed = parseNbpRates([
      {
        table: 'A',
        no: '253/A/NBP/2026',
        effectiveDate: '2026-12-31',
        rates: [
          { code: 'USD', mid: 4.1874 },
          { code: 'EUR', mid: 4.4405 },
          { code: 'UAH', mid: 0.0923 },
        ],
      },
    ])
    expect(parsed.effectiveDate).toBe('2026-12-31')
    expect(parsed.rates).toEqual({
      PLN: 1,
      USD: 4.1874,
      EUR: 4.4405,
      UAH: 0.0923,
    })
  })

  it('rejects an incomplete NBP table', () => {
    expect(() =>
      parseNbpRates([
        {
          table: 'A',
          effectiveDate: '2026-12-31',
          rates: [
            { code: 'USD', mid: 4.1874 },
            { code: 'EUR', mid: 4.4405 },
          ],
        },
      ]),
    ).toThrow('UAH')
  })

  it('checks the cached table age against the refresh window', () => {
    const fetchedAt = '2027-01-01T08:00:00.000Z'
    const cached = {
      base: 'PLN' as const,
      source: 'NBP' as const,
      effectiveDate: '2026-12-31',
      fetchedAt,
      rates,
    }
    const freshAt = Date.parse(fetchedAt) + 5 * 60 * 60 * 1000
    const staleAt = Date.parse(fetchedAt) + 7 * 60 * 60 * 1000
    expect(isRatesFresh(cached, freshAt)).toBe(true)
    expect(isRatesFresh(cached, staleAt)).toBe(false)
  })

  it('converts cross-currency amounts', () => {
    expect(convertCurrency(100, 'EUR', 'USD', rates)).toBe(200)
    expect(convertCurrency(100, 'USD', 'EUR', rates)).toBe(50)
    expect(convertCurrency(100, 'USD', 'PLN', rates)).toBe(200)
    expect(convertCurrency(1000, 'UAH', 'PLN', rates)).toBe(100)
  })

  it('sums every currency into one equivalent', () => {
    const result = equivalentTotals(
      [
        { currency: 'UAH', saved: 1000, target: 2000, remaining: 1000 },
        { currency: 'USD', saved: 100, target: 200, remaining: 100 },
        { currency: 'EUR', saved: 50, target: 100, remaining: 50 },
      ],
      'USD',
      rates,
    )
    expect(result).toEqual({
      saved: 250,
      target: 500,
      remaining: 250,
      progress: 50,
    })
  })
})
