import { describe, expect, it } from 'vitest'
import {
  budgetProgress,
  expenseBreakdown,
  monthTransactions,
  monthlyTrend,
  summarize,
} from './budget'
import type { Budget, Category, Transaction } from './types'

const categories: Category[] = [
  {
    id: 'food',
    name: 'Продукти',
    kind: 'expense',
    icon: '🛒',
    color: '#E76F51',
    sort_order: 10,
    archived: false,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'salary',
    name: 'Зарплата',
    kind: 'income',
    icon: '💼',
    color: '#2A9D8F',
    sort_order: 10,
    archived: false,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'home',
    name: 'Житло',
    kind: 'expense',
    icon: '🏠',
    color: '#2A9D8F',
    sort_order: 20,
    archived: false,
    created_at: '2026-01-01T00:00:00Z',
  },
]

function transaction(
  id: string,
  type: Transaction['type'],
  amount: number,
  category_id: string,
  occurred_on: string,
): Transaction {
  return {
    id,
    type,
    amount,
    category_id,
    occurred_on,
    note: null,
    created_by: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  }
}

const transactions: Transaction[] = [
  transaction('1', 'income', 50000, 'salary', '2026-12-01'),
  transaction('2', 'expense', 12000, 'food', '2026-12-02'),
  transaction('3', 'expense', 8000, 'home', '2026-12-03'),
  transaction('4', 'expense', 3000, 'food', '2026-12-04'),
  transaction('5', 'expense', 1000, 'food', '2026-11-04'),
]

describe('budget calculations', () => {
  it('filters transactions by month', () => {
    expect(monthTransactions(transactions, '2026-12')).toHaveLength(4)
    expect(monthTransactions(transactions, '2026-11')).toHaveLength(1)
  })

  it('summarizes income, expenses, balance and savings rate', () => {
    const result = summarize(monthTransactions(transactions, '2026-12'))
    expect(result.income).toBe(50000)
    expect(result.expense).toBe(23000)
    expect(result.balance).toBe(27000)
    expect(result.savingsRate).toBeCloseTo(54)
  })

  it('returns an empty summary for a month without data', () => {
    expect(summarize([])).toEqual({
      income: 0,
      expense: 0,
      balance: 0,
      savingsRate: 0,
    })
  })

  it('groups expenses by category, biggest first, with shares', () => {
    const result = expenseBreakdown(
      monthTransactions(transactions, '2026-12'),
      categories,
    )
    expect(result.map((item) => item.categoryId)).toEqual(['food', 'home'])
    expect(result[0].total).toBe(15000)
    expect(result[0].share).toBeCloseTo((15000 / 23000) * 100)
    expect(result[1].total).toBe(8000)
  })

  it('attributes uncategorised expenses', () => {
    const result = expenseBreakdown(
      [transaction('x', 'expense', 500, '', '2026-12-05')],
      categories,
    )
    expect(result[0].name).toBe('Без категорії')
    expect(result[0].total).toBe(500)
  })

  it('computes budget progress and overdraw', () => {
    const budgets: Budget[] = [
      {
        id: 'b1',
        category_id: 'food',
        month: '2026-12-01',
        amount: 15000,
        created_by: null,
        created_at: '2026-12-01T00:00:00Z',
      },
      {
        id: 'b2',
        category_id: 'home',
        month: '2026-12-01',
        amount: 5000,
        created_by: null,
        created_at: '2026-12-01T00:00:00Z',
      },
    ]
    const result = budgetProgress(budgets, transactions, categories, '2026-12')
    const food = result.find((item) => item.budget.id === 'b1')!
    const home = result.find((item) => item.budget.id === 'b2')!
    expect(food.spent).toBe(15000)
    expect(food.usedPercent).toBe(100)
    expect(food.overdrawn).toBe(false)
    expect(home.spent).toBe(8000)
    expect(home.remaining).toBe(-3000)
    expect(home.overdrawn).toBe(true)
  })

  it('builds a six-month trend ending at the selected month', () => {
    const trend = monthlyTrend(transactions, '2026-12', 3)
    expect(trend.map((point) => point.monthKey)).toEqual([
      '2026-10',
      '2026-11',
      '2026-12',
    ])
    expect(trend[1].expense).toBe(1000)
    expect(trend[2].balance).toBe(27000)
  })
})
