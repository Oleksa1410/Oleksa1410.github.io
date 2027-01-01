import { roundMoney } from './budget'
import { CURRENCY_CODES } from './currency'
import type {
  CurrencyCode,
  SavingsContribution,
  SavingsFlow,
  SavingsGoal,
} from './types'

export interface SavingsProgress {
  saved: number
  remaining: number
  over: number
  progress: number
  completed: boolean
  hasTarget: boolean
}

export interface SavingsGoalRow extends SavingsProgress {
  goal: SavingsGoal
}

export interface CurrencySavingsTotals {
  currency: CurrencyCode
  saved: number
  target: number
  remaining: number
  progress: number
  totalGoals: number
  completedGoals: number
  activeGoals: number
}

export interface SavingsOverview {
  totalGoals: number
  completedGoals: number
  activeGoals: number
  rows: SavingsGoalRow[]
  currencies: CurrencySavingsTotals[]
}

export function contributionDelta(contribution: SavingsContribution): number {
  return contribution.type === 'deposit'
    ? contribution.amount
    : -contribution.amount
}

export function savedForGoal(
  contributions: SavingsContribution[],
  goalId: string,
): number {
  let total = 0
  for (const contribution of contributions) {
    if (contribution.goal_id === goalId) total += contributionDelta(contribution)
  }
  return roundMoney(total)
}

export interface SavingsBalanceAdjustment {
  type: SavingsFlow
  amount: number
}

/**
 * Difference between the current saved total and a desired balance. A direct
 * edit of the balance is stored as one auditable deposit/withdrawal movement.
 */
export function savingsBalanceAdjustment(
  currentSaved: number,
  desiredBalance: number,
): SavingsBalanceAdjustment | null {
  const difference = roundMoney(desiredBalance - currentSaved)
  if (Math.abs(difference) < 0.005) return null
  return {
    type: difference > 0 ? 'deposit' : 'withdrawal',
    amount: Math.abs(difference),
  }
}

export function missingSavingsGoalIds(
  goals: SavingsGoal[],
  contributions: SavingsContribution[],
): string[] {
  const goalIds = new Set(goals.map((goal) => goal.id))
  const missing = new Set<string>()
  for (const contribution of contributions) {
    if (!goalIds.has(contribution.goal_id)) missing.add(contribution.goal_id)
  }
  return [...missing]
}

export function savingsProgress(
  goal: SavingsGoal,
  saved: number,
): SavingsProgress {
  const target = goal.target_amount
  const hasTarget = target > 0
  return {
    saved,
    remaining: hasTarget ? roundMoney(target - saved) : 0,
    over: hasTarget ? roundMoney(Math.max(saved - target, 0)) : 0,
    progress: hasTarget
      ? Math.min(100, Math.max(0, (saved / target) * 100))
      : 0,
    completed: hasTarget && saved >= target,
    hasTarget,
  }
}

export function savingGoalRows(
  goals: SavingsGoal[],
  contributions: SavingsContribution[],
): SavingsGoalRow[] {
  const savedByGoal = new Map<string, number>()
  for (const contribution of contributions) {
    savedByGoal.set(
      contribution.goal_id,
      (savedByGoal.get(contribution.goal_id) ?? 0) +
        contributionDelta(contribution),
    )
  }

  return goals
    .map((goal) => ({
      goal,
      ...savingsProgress(
        goal,
        roundMoney(savedByGoal.get(goal.id) ?? 0),
      ),
    }))
    .sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1
      if (a.goal.target_date !== b.goal.target_date) {
        if (!a.goal.target_date) return 1
        if (!b.goal.target_date) return -1
        return a.goal.target_date.localeCompare(b.goal.target_date)
      }
      return a.goal.created_at.localeCompare(b.goal.created_at)
    })
}

export function sortSavingsContributions(
  contributions: SavingsContribution[],
): SavingsContribution[] {
  return [...contributions].sort((a, b) => {
    if (a.occurred_on !== b.occurred_on) {
      return a.occurred_on < b.occurred_on ? 1 : -1
    }
    return a.created_at < b.created_at ? 1 : -1
  })
}

export function savingsOverview(
  goals: SavingsGoal[],
  contributions: SavingsContribution[],
): SavingsOverview {
  const rows = savingGoalRows(goals, contributions)
  const completedGoals = rows.filter((row) => row.completed).length

  const byCurrency = new Map<
    CurrencyCode,
    {
      saved: number
      target: number
      remaining: number
      totalGoals: number
      completedGoals: number
    }
  >()
  for (const row of rows) {
    const current = byCurrency.get(row.goal.currency) ?? {
      saved: 0,
      target: 0,
      remaining: 0,
      totalGoals: 0,
      completedGoals: 0,
    }
    current.saved += row.saved
    current.target += row.goal.target_amount
    current.remaining += Math.max(row.remaining, 0)
    current.totalGoals += 1
    if (row.completed) current.completedGoals += 1
    byCurrency.set(row.goal.currency, current)
  }

  const currencies = CURRENCY_CODES.flatMap((currency) => {
    const current = byCurrency.get(currency)
    if (!current) return []
    const saved = roundMoney(current.saved)
    const target = roundMoney(current.target)
    return [
      {
        currency,
        saved,
        target,
        remaining: roundMoney(current.remaining),
        progress: target > 0 ? Math.min(100, (saved / target) * 100) : 0,
        totalGoals: current.totalGoals,
        completedGoals: current.completedGoals,
        activeGoals: current.totalGoals - current.completedGoals,
      },
    ]
  })

  return {
    totalGoals: rows.length,
    completedGoals,
    activeGoals: rows.length - completedGoals,
    rows,
    currencies,
  }
}
