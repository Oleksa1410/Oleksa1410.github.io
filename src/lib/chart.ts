import { BASE_CURRENCY } from './currency'

export { formatMonthShort } from './dates'

/** Compact display for chart tooltips/captions. */
export function formatMoneyShort(value: number): string {
  return new Intl.NumberFormat('uk-UA', {
    style: 'currency',
    currency: BASE_CURRENCY,
    currencyDisplay: 'narrowSymbol',
    notation: value >= 1_000_000 ? 'compact' : 'standard',
    maximumFractionDigits: value >= 100_000 ? 0 : 1,
  }).format(value)
}
