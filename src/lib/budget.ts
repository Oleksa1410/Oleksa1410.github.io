import { shiftMonth } from './dates'
import type { Budget, Category, Transaction } from './types'

export interface PeriodSummary {
  income: number
  expense: number
  balance: number
  savingsRate: number
}

export interface CategorySpending {
  categoryId: string | null
  name: string
  icon: string
  color: string
  total: number
  share: number
}

export interface BudgetProgress {
  budget: Budget
  category: Category | undefined
  spent: number
  remaining: number
  usedPercent: number
  overdrawn: boolean
}

export interface MonthPoint {
  monthKey: string
  income: number
  expense: number
  balance: number
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export function monthTransactions(
  transactions: Transaction[],
  monthKey: string,
): Transaction[] {
  return transactions.filter((t) => t.occurred_on.startsWith(monthKey))
}

export function summarize(transactions: Transaction[]): PeriodSummary {
  let income = 0
  let expense = 0
  for (const transaction of transactions) {
    if (transaction.type === 'income') income += transaction.amount
    else expense += transaction.amount
  }
  income = roundMoney(income)
  expense = roundMoney(expense)
  return {
    income,
    expense,
    balance: roundMoney(income - expense),
    savingsRate: income > 0 ? ((income - expense) / income) * 100 : 0,
  }
}

/** Expense totals grouped by category, biggest first. */
export function expenseBreakdown(
  transactions: Transaction[],
  categories: Category[],
): CategorySpending[] {
  const byId = new Map(categories.map((category) => [category.id, category]))
  const totals = new Map<string | null, number>()

  for (const transaction of transactions) {
    if (transaction.type !== 'expense') continue
    const key = transaction.category_id
    totals.set(key, (totals.get(key) ?? 0) + transaction.amount)
  }

  const grandTotal = [...totals.values()].reduce((sum, value) => sum + value, 0)
  return [...totals.entries()]
    .map(([categoryId, total]) => {
      const category = categoryId ? byId.get(categoryId) : undefined
      return {
        categoryId,
        name: category?.name ?? 'Без категорії',
        icon: category?.icon ?? '📦',
        color: category?.color ?? '#8D99AE',
        total: roundMoney(total),
        share: grandTotal > 0 ? (total / grandTotal) * 100 : 0,
      }
    })
    .sort((a, b) => b.total - a.total)
}

export function budgetProgress(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  monthKey: string,
): BudgetProgress[] {
  const categoryById = new Map(categories.map((c) => [c.id, c]))
  const spentByCategory = new Map<string, number>()
  for (const transaction of monthTransactions(transactions, monthKey)) {
    if (transaction.type !== 'expense' || !transaction.category_id) continue
    spentByCategory.set(
      transaction.category_id,
      (spentByCategory.get(transaction.category_id) ?? 0) +
        transaction.amount,
    )
  }

  return budgets
    .filter((budget) => budget.month.startsWith(monthKey))
    .map((budget) => {
      const spent = roundMoney(spentByCategory.get(budget.category_id) ?? 0)
      const remaining = roundMoney(budget.amount - spent)
      return {
        budget,
        category: categoryById.get(budget.category_id),
        spent,
        remaining,
        usedPercent: budget.amount > 0 ? (spent / budget.amount) * 100 : 0,
        overdrawn: remaining < 0,
      }
    })
    .sort((a, b) => {
      const orderA = a.category?.sort_order ?? 999
      const orderB = b.category?.sort_order ?? 999
      return orderA - orderB
    })
}

export function monthlyTrend(
  transactions: Transaction[],
  endMonth: string,
  count = 6,
): MonthPoint[] {
  const points: MonthPoint[] = []
  for (let i = count - 1; i >= 0; i -= 1) {
    const monthKey = shiftMonth(endMonth, -i)
    const summary = summarize(monthTransactions(transactions, monthKey))
    points.push({
      monthKey,
      income: summary.income,
      expense: summary.expense,
      balance: summary.balance,
    })
  }
  return points
}

export function totalBudget(progress: BudgetProgress[]): number {
  return roundMoney(progress.reduce((sum, item) => sum + item.budget.amount, 0))
}

export function totalSpentWithBudgets(progress: BudgetProgress[]): number {
  return roundMoney(progress.reduce((sum, item) => sum + item.spent, 0))
}
