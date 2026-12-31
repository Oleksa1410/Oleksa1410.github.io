import { roundMoney } from './budget'
import type { SavingsContribution, SavingsGoal } from './types'

export interface SavingsProgress {
  saved: number
  remaining: number
  over: number
  progress: number
  completed: boolean
}

export interface SavingsGoalRow extends SavingsProgress {
  goal: SavingsGoal
}

export interface SavingsOverview {
  saved: number
  target: number
  remaining: number
  progress: number
  totalGoals: number
  completedGoals: number
  activeGoals: number
  rows: SavingsGoalRow[]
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

export function savingsProgress(
  goal: SavingsGoal,
  saved: number,
): SavingsProgress {
  const target = goal.target_amount
  const remaining = roundMoney(target - saved)
  const over = roundMoney(Math.max(saved - target, 0))
  return {
    saved,
    remaining,
    over,
    progress: target > 0 ? Math.min(100, Math.max(0, (saved / target) * 100)) : 0,
    completed: saved >= target,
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
  const saved = roundMoney(rows.reduce((sum, row) => sum + row.saved, 0))
  const target = roundMoney(
    rows.reduce((sum, row) => sum + row.goal.target_amount, 0),
  )
  const remaining = roundMoney(
    rows.reduce((sum, row) => sum + Math.max(row.remaining, 0), 0),
  )
  const completedGoals = rows.filter((row) => row.completed).length

  return {
    saved,
    target,
    remaining,
    progress: target > 0 ? Math.min(100, (saved / target) * 100) : 0,
    totalGoals: rows.length,
    completedGoals,
    activeGoals: rows.length - completedGoals,
    rows,
  }
}
