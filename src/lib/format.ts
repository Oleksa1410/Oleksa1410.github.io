import { BASE_CURRENCY, formatCurrency } from './currency'

export function parseAmount(value: string): number {
  const normalized = value.replace(/\s/g, '').replace(',', '.')
  if (!normalized) return Number.NaN
  return Number(normalized)
}

export function formatAmountInput(value: number): string {
  return Number.isInteger(value) ? String(value) : String(value).replace('.', ',')
}

export function formatMoney(
  value: number,
  options: { sign?: 'auto' | 'always' | 'never'; decimals?: boolean } = {},
): string {
  return formatCurrency(value, BASE_CURRENCY, options)
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('uk-UA', {
    maximumFractionDigits: 2,
  }).format(value)
}

export function percent(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `${new Intl.NumberFormat('uk-UA', { maximumFractionDigits: value < 10 ? 1 : 0 }).format(value)}%`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}
