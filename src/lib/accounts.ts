import { roundMoney } from './budget'
import { CURRENCY_CODES } from './currency'
import { convertCurrency } from './exchangeRates'
import type {
  Account,
  AccountEntry,
  AccountKind,
  CurrencyCode,
} from './types'

export const ACCOUNT_KIND_LABELS: Record<AccountKind, string> = {
  bank: 'Банківський рахунок',
  card: 'Картка',
  cash: 'Готівка',
}

export const ACCOUNT_KIND_OPTIONS: AccountKind[] = ['bank', 'card', 'cash']

export interface CurrencyAccountTotals {
  currency: CurrencyCode
  balance: number
  totalAccounts: number
}

export interface AccountMovementGroup {
  key: string
  transferId: string | null
  occurred_on: string
  createdAt: string
  note: string | null
  entries: AccountEntry[]
}

export interface AccountFundsSummary {
  total: number
  convertedCurrencies: CurrencyCode[]
  missingCurrencies: CurrencyCode[]
}

export function accountBalance(
  account: Account,
  entries: AccountEntry[],
): number {
  let total = account.opening_balance
  for (const entry of entries) {
    if (entry.account_id === account.id) total += entry.amount
  }
  return roundMoney(total)
}

export function accountBalances(
  accounts: Account[],
  entries: AccountEntry[],
): Map<string, number> {
  const totals = new Map<string, number>()
  for (const account of accounts) {
    totals.set(account.id, account.opening_balance)
  }
  for (const entry of entries) {
    const current = totals.get(entry.account_id)
    if (current !== undefined) totals.set(entry.account_id, current + entry.amount)
  }
  for (const [id, value] of totals) totals.set(id, roundMoney(value))
  return totals
}

export function sortAccounts(accounts: Account[]): Account[] {
  const order = new Map(CURRENCY_CODES.map((code, index) => [code, index]))
  return [...accounts].sort((a, b) => {
    const currencyDiff =
      (order.get(a.currency) ?? CURRENCY_CODES.length) -
      (order.get(b.currency) ?? CURRENCY_CODES.length)
    if (currencyDiff !== 0) return currencyDiff
    return a.name.localeCompare(b.name, 'uk')
  })
}

export function accountCurrencyTotals(
  accounts: Account[],
  entries: AccountEntry[],
): CurrencyAccountTotals[] {
  const balances = accountBalances(accounts, entries)
  const totals = new Map<CurrencyCode, { balance: number; totalAccounts: number }>()

  for (const account of accounts) {
    const current = totals.get(account.currency) ?? {
      balance: 0,
      totalAccounts: 0,
    }
    totals.set(account.currency, {
      balance: roundMoney(current.balance + (balances.get(account.id) ?? 0)),
      totalAccounts: current.totalAccounts + 1,
    })
  }

  return CURRENCY_CODES.flatMap((currency) => {
    const total = totals.get(currency)
    if (!total) return []
    return [{ currency, ...total }]
  })
}

/**
 * Current account balances in the selected currency. Accounts in the target
 * currency are always included; foreign accounts are converted when NBP rates
 * are available and reported as missing otherwise.
 */
export function accountFundsInCurrency(
  accounts: Account[],
  entries: AccountEntry[],
  targetCurrency: CurrencyCode,
  rates: Record<CurrencyCode, number> | null,
): AccountFundsSummary {
  let total = 0
  const convertedCurrencies: CurrencyCode[] = []
  const missingCurrencies: CurrencyCode[] = []

  for (const item of accountCurrencyTotals(accounts, entries)) {
    if (item.currency === targetCurrency) {
      total += item.balance
      continue
    }
    if (!rates) {
      missingCurrencies.push(item.currency)
      continue
    }
    const converted = convertCurrency(
      item.balance,
      item.currency,
      targetCurrency,
      rates,
    )
    if (!Number.isFinite(converted)) {
      missingCurrencies.push(item.currency)
      continue
    }
    total += converted
    convertedCurrencies.push(item.currency)
  }

  return {
    total: roundMoney(total),
    convertedCurrencies,
    missingCurrencies,
  }
}

export function sortAccountEntries(entries: AccountEntry[]): AccountEntry[] {
  return [...entries].sort((a, b) => {
    const dateDiff = b.occurred_on.localeCompare(a.occurred_on)
    if (dateDiff !== 0) return dateDiff
    return b.created_at.localeCompare(a.created_at)
  })
}

export function groupAccountEntries(
  entries: AccountEntry[],
): AccountMovementGroup[] {
  const groups = new Map<string, AccountMovementGroup>()

  for (const entry of sortAccountEntries(entries)) {
    const key = entry.transfer_id ?? entry.id
    const existing = groups.get(key)
    if (existing) {
      existing.entries.push(entry)
      if (entry.created_at > existing.createdAt) existing.createdAt = entry.created_at
    } else {
      groups.set(key, {
        key,
        transferId: entry.transfer_id,
        occurred_on: entry.occurred_on,
        createdAt: entry.created_at,
        note: entry.note,
        entries: [entry],
      })
    }
  }

  return [...groups.values()].sort((a, b) => {
    const dateDiff = b.occurred_on.localeCompare(a.occurred_on)
    if (dateDiff !== 0) return dateDiff
    return b.createdAt.localeCompare(a.createdAt)
  })
}
