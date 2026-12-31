import type { CurrencyCode } from './types'

export const CURRENCY_CODES: CurrencyCode[] = ['UAH', 'USD', 'EUR', 'PLN']

export const EQUIVALENT_CURRENCIES = ['PLN', 'USD', 'EUR'] as const
export type EquivalentCurrency = (typeof EQUIVALENT_CURRENCIES)[number]
export const DEFAULT_EQUIVALENT_CURRENCY: EquivalentCurrency = 'PLN'

export const CURRENCY_META: Record<
  CurrencyCode,
  { code: CurrencyCode; symbol: string; name: string }
> = {
  UAH: { code: 'UAH', symbol: '₴', name: 'Гривня' },
  USD: { code: 'USD', symbol: '$', name: 'Долар США' },
  EUR: { code: 'EUR', symbol: '€', name: 'Євро' },
  PLN: { code: 'PLN', symbol: 'zł', name: 'Злотий' },
}

export interface CurrencyFormatOptions {
  sign?: 'auto' | 'always' | 'never'
  decimals?: boolean
}

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return (
    typeof value === 'string' &&
    (CURRENCY_CODES as string[]).includes(value)
  )
}

export function normalizeCurrency(value: unknown): CurrencyCode {
  return isCurrencyCode(value) ? value : 'UAH'
}

export function isEquivalentCurrency(
  value: unknown,
): value is EquivalentCurrency {
  return (
    typeof value === 'string' &&
    (EQUIVALENT_CURRENCIES as readonly string[]).includes(value)
  )
}

export function currencySymbol(currency: CurrencyCode): string {
  return CURRENCY_META[currency].symbol
}

export function formatCurrency(
  value: number,
  currency: CurrencyCode,
  options: CurrencyFormatOptions = {},
): string {
  const sign = options.sign ?? 'auto'
  const decimals =
    options.decimals ?? (!Number.isInteger(value) && Math.abs(value) < 100_000)
  const formatter = new Intl.NumberFormat('uk-UA', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  })
  const abs = formatter.format(Math.abs(value))
  if (value < 0) return `−${abs}`
  if (sign === 'always' && value > 0) return `+${abs}`
  return abs
}
