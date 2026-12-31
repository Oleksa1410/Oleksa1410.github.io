import type { EquivalentCurrency } from './currency'
import { CURRENCY_CODES } from './currency'
import type { CurrencyCode } from './types'

export interface ExchangeRates {
  base: 'PLN'
  source: 'NBP'
  effectiveDate: string
  fetchedAt: string
  rates: Record<CurrencyCode, number>
}

export interface EquivalentSourceTotals {
  currency: CurrencyCode
  saved: number
  target: number
  remaining: number
}

export interface EquivalentTotals {
  saved: number
  target: number
  remaining: number
  progress: number
}

const NBP_API_URL =
  'https://api.nbp.pl/api/exchangerates/tables/A/?format=json'
const RATES_STORAGE_KEY = 'family-budget-nbp-rates-v1'
const RATES_CACHE_TTL_MS = 6 * 60 * 60 * 1000

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

function isExchangeRates(value: unknown): value is ExchangeRates {
  if (!value || typeof value !== 'object') return false
  const rates = value as Record<string, unknown>
  if (
    rates.base !== 'PLN' ||
    rates.source !== 'NBP' ||
    typeof rates.effectiveDate !== 'string' ||
    typeof rates.fetchedAt !== 'string'
  ) {
    return false
  }
  if (!rates.rates || typeof rates.rates !== 'object') return false
  const byCode = rates.rates as Record<string, unknown>
  return CURRENCY_CODES.every((code) => isPositiveNumber(byCode[code]))
}

export function parseNbpRates(data: unknown): ExchangeRates {
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('NBP response is empty')
  }
  const table = data[0] as Record<string, unknown>
  if (
    table.table !== 'A' ||
    typeof table.effectiveDate !== 'string' ||
    !Array.isArray(table.rates)
  ) {
    throw new Error('NBP response has an unexpected shape')
  }

  const byCode = new Map<string, number>()
  for (const item of table.rates) {
    if (!item || typeof item !== 'object') continue
    const entry = item as Record<string, unknown>
    if (typeof entry.code === 'string' && isPositiveNumber(entry.mid)) {
      byCode.set(entry.code, entry.mid)
    }
  }

  const rates: Partial<Record<CurrencyCode, number>> = { PLN: 1 }
  for (const code of ['UAH', 'USD', 'EUR'] as const) {
    const mid = byCode.get(code)
    if (!isPositiveNumber(mid)) {
      throw new Error(`NBP response is missing ${code}`)
    }
    rates[code] = mid
  }

  return {
    base: 'PLN',
    source: 'NBP',
    effectiveDate: table.effectiveDate,
    fetchedAt: new Date().toISOString(),
    rates: rates as Record<CurrencyCode, number>,
  }
}

export async function fetchNbpRates(): Promise<ExchangeRates> {
  const response = await fetch(NBP_API_URL, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) {
    throw new Error(`NBP request failed with status ${response.status}`)
  }
  const data: unknown = await response.json()
  return parseNbpRates(data)
}

export function readCachedRates(): ExchangeRates | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(RATES_STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    return isExchangeRates(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function saveCachedRates(rates: ExchangeRates): void {
  try {
    window.localStorage.setItem(RATES_STORAGE_KEY, JSON.stringify(rates))
  } catch {
    // The app can still work while the page is open without localStorage.
  }
}

export function isRatesFresh(
  rates: ExchangeRates,
  now = Date.now(),
): boolean {
  const fetchedAt = Date.parse(rates.fetchedAt)
  return (
    Number.isFinite(fetchedAt) && now - fetchedAt < RATES_CACHE_TTL_MS
  )
}

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: Record<CurrencyCode, number>,
): number {
  if (from === to) return amount
  const source = rates[from]
  const target = rates[to]
  if (!isPositiveNumber(source) || !isPositiveNumber(target)) {
    return Number.NaN
  }
  return (amount * source) / target
}

export function equivalentTotals(
  sources: EquivalentSourceTotals[],
  currency: EquivalentCurrency,
  rates: Record<CurrencyCode, number>,
): EquivalentTotals | null {
  let saved = 0
  let target = 0
  let remaining = 0

  for (const source of sources) {
    const savedInCurrency = convertCurrency(
      source.saved,
      source.currency,
      currency,
      rates,
    )
    const targetInCurrency = convertCurrency(
      source.target,
      source.currency,
      currency,
      rates,
    )
    const remainingInCurrency = convertCurrency(
      source.remaining,
      source.currency,
      currency,
      rates,
    )
    if (
      !Number.isFinite(savedInCurrency) ||
      !Number.isFinite(targetInCurrency) ||
      !Number.isFinite(remainingInCurrency)
    ) {
      return null
    }
    saved += savedInCurrency
    target += targetInCurrency
    remaining += remainingInCurrency
  }

  const roundedSaved = roundMoney(saved)
  const roundedTarget = roundMoney(target)
  return {
    saved: roundedSaved,
    target: roundedTarget,
    remaining: roundMoney(remaining),
    progress:
      roundedTarget > 0
        ? Math.min(100, (roundedSaved / roundedTarget) * 100)
        : 0,
  }
}
