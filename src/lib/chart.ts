export { formatMonthShort } from './dates'

/** Compact display for chart tooltips/captions. */
export function formatMoneyShort(value: number): string {
  return new Intl.NumberFormat('uk-UA', {
    style: 'currency',
    currency: 'UAH',
    currencyDisplay: 'narrowSymbol',
    notation: value >= 1_000_000 ? 'compact' : 'standard',
    maximumFractionDigits: value >= 100_000 ? 0 : 1,
  }).format(value)
}
