import { describe, expect, it } from 'vitest'
import {
  accountBalance,
  accountBalances,
  accountCurrencyTotals,
  accountFundsInCurrency,
  groupAccountEntries,
  sortAccounts,
} from './accounts'
import type { Account, AccountEntry } from './types'

const accounts: Account[] = [
  {
    id: 'uah',
    name: 'Monobank',
    bank: 'Monobank',
    kind: 'card',
    currency: 'UAH',
    opening_balance: 1_000,
    created_by: null,
    created_at: '2027-01-01T10:00:00.000Z',
    updated_at: '2027-01-01T10:00:00.000Z',
  },
  {
    id: 'pln',
    name: 'PKO BP',
    bank: 'PKO BP',
    kind: 'bank',
    currency: 'PLN',
    opening_balance: 500,
    created_by: null,
    created_at: '2027-01-01T10:00:00.000Z',
    updated_at: '2027-01-01T10:00:00.000Z',
  },
]

const entries: AccountEntry[] = [
  {
    id: 'entry-1',
    account_id: 'pln',
    amount: -200,
    occurred_on: '2027-01-02',
    note: 'Переказ',
    transfer_id: 'transfer-1',
    created_by: null,
    created_at: '2027-01-02T10:00:00.000Z',
  },
  {
    id: 'entry-2',
    account_id: 'uah',
    amount: 100,
    occurred_on: '2027-01-02',
    note: 'Переказ',
    transfer_id: 'transfer-1',
    created_by: null,
    created_at: '2027-01-02T10:00:00.000Z',
  },
  {
    id: 'entry-3',
    account_id: 'pln',
    amount: 25,
    occurred_on: '2027-01-03',
    note: 'Коригування',
    transfer_id: null,
    created_by: null,
    created_at: '2027-01-03T10:00:00.000Z',
  },
]

describe('account helpers', () => {
  it('calculates current balances from opening balances and entries', () => {
    expect(accountBalance(accounts[0], entries)).toBe(1_100)
    expect(accountBalance(accounts[1], entries)).toBe(325)
    expect(accountBalances(accounts, entries).get('pln')).toBe(325)
    expect(accountBalances(accounts, entries).get('uah')).toBe(1_100)
  })

  it('groups transfer entries and keeps manual adjustments separate', () => {
    const groups = groupAccountEntries(entries)
    expect(groups).toHaveLength(2)
    expect(groups.find((group) => group.transferId === 'transfer-1')).toMatchObject({
      transferId: 'transfer-1',
    })
    const transfer = groups.find((group) => group.transferId === 'transfer-1')
    expect(transfer?.entries).toHaveLength(2)
    expect(transfer?.entries.map((entry) => entry.amount).sort((a, b) => a - b)).toEqual([
      -200, 100,
    ])
  })

  it('sorts currencies as PLN, EUR, USD, UAH and totals only present ones', () => {
    expect(sortAccounts(accounts).map((account) => account.currency)).toEqual([
      'PLN',
      'UAH',
    ])
    expect(
      accountCurrencyTotals(accounts, entries).map((item) => ({
        currency: item.currency,
        balance: item.balance,
      })),
    ).toEqual([
      { currency: 'PLN', balance: 325 },
      { currency: 'UAH', balance: 1_100 },
    ])
  })

  it('values account balances in the target currency and reports missing rates', () => {
    const rates = { PLN: 1, EUR: 4, USD: 2, UAH: 0.1 }
    const valued = accountFundsInCurrency(accounts, entries, 'PLN', rates)
    expect(valued.total).toBe(435)
    expect(valued.convertedCurrencies).toEqual(['UAH'])
    expect(valued.missingCurrencies).toEqual([])

    const partial = accountFundsInCurrency(accounts, entries, 'PLN', null)
    expect(partial.total).toBe(325)
    expect(partial.convertedCurrencies).toEqual([])
    expect(partial.missingCurrencies).toEqual(['UAH'])
  })
})
