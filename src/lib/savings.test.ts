import { describe, expect, it } from 'vitest'
import type { SavingsContribution, SavingsGoal } from './types'
import {
  missingSavingsGoalIds,
  savedForGoal,
  savingGoalRows,
  savingsBalanceAdjustment,
  savingsOverview,
  savingsProgress,
} from './savings'

const goal = (overrides: Partial<SavingsGoal> = {}): SavingsGoal => ({
  id: 'goal-1',
  name: 'Відпустка',
  target_amount: 50_000,
  currency: 'UAH',
  target_date: null,
  note: null,
  icon: '🎯',
  color: '#FF6A1A',
  created_by: 'user-1',
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
  ...overrides,
})

const contribution = (
  overrides: Partial<SavingsContribution> = {},
): SavingsContribution => ({
  id: 'contribution-1',
  goal_id: 'goal-1',
  type: 'deposit',
  amount: 10_000,
  occurred_on: '2026-01-10',
  note: null,
  created_by: 'user-1',
  created_at: '2026-01-10T10:00:00.000Z',
  ...overrides,
})

describe('savings calculations', () => {
  it('sums deposits and withdrawals for one goal only', () => {
    const contributions = [
      contribution({ id: 'a', amount: 12_000 }),
      contribution({ id: 'b', amount: 3_000, type: 'withdrawal' }),
      contribution({ id: 'c', goal_id: 'goal-2', amount: 50_000 }),
    ]

    expect(savedForGoal(contributions, 'goal-1')).toBe(9_000)
    expect(savedForGoal(contributions, 'goal-2')).toBe(50_000)
  })

  it('finds history rows whose piggy bank did not load', () => {
    const contributions = [
      contribution({ id: 'a' }),
      contribution({ id: 'b', goal_id: 'goal-missing' }),
      contribution({ id: 'c', goal_id: 'goal-missing' }),
    ]
    expect(missingSavingsGoalIds([goal()], contributions)).toEqual([
      'goal-missing',
    ])
    expect(missingSavingsGoalIds([goal()], [contribution()])).toEqual([])
  })

  it('turns a balance edit into a correction movement', () => {
    expect(savingsBalanceAdjustment(3_325, 3_500)).toEqual({
      type: 'deposit',
      amount: 175,
    })
    expect(savingsBalanceAdjustment(3_325, 3_000)).toEqual({
      type: 'withdrawal',
      amount: 325,
    })
    expect(savingsBalanceAdjustment(3_325, 3_325)).toBeNull()
  })

  it('calculates progress and completion', () => {
    expect(savingsProgress(goal(), 25_000)).toMatchObject({
      progress: 50,
      remaining: 25_000,
      over: 0,
      completed: false,
    })
    expect(savingsProgress(goal(), 55_000)).toMatchObject({
      progress: 100,
      remaining: -5_000,
      over: 5_000,
      completed: true,
      hasTarget: true,
    })
  })

  it('treats a zero target as an open-ended piggy bank', () => {
    expect(savingsProgress(goal({ target_amount: 0 }), 1_000)).toMatchObject({
      saved: 1_000,
      progress: 0,
      remaining: 0,
      over: 0,
      completed: false,
      hasTarget: false,
    })
  })

  it('sorts active goals before completed ones and sums an overview', () => {
    const goals = [
      goal({ id: 'done', name: 'Готово', target_amount: 10_000, target_date: '2026-02-01' }),
      goal({ id: 'food', name: 'Подушка', target_amount: 30_000, target_date: '2026-05-01' }),
    ]
    const contributions = [
      contribution({ id: 'a', goal_id: 'done', amount: 10_000 }),
      contribution({ id: 'b', goal_id: 'food', amount: 10_000 }),
      contribution({ id: 'c', goal_id: 'food', type: 'withdrawal', amount: 2_000 }),
    ]

    const rows = savingGoalRows(goals, contributions)
    expect(rows.map((row) => row.goal.id)).toEqual(['food', 'done'])

    const overview = savingsOverview(goals, contributions)
    expect(overview).toMatchObject({
      completedGoals: 1,
      activeGoals: 1,
      totalGoals: 2,
    })
    expect(overview.currencies).toEqual([
      {
        currency: 'UAH',
        saved: 18_000,
        target: 40_000,
        remaining: 22_000,
        progress: 45,
        totalGoals: 2,
        completedGoals: 1,
        activeGoals: 1,
      },
    ])
  })

  it('does not count a zero-target piggy bank as completed', () => {
    const overview = savingsOverview(
      [goal({ id: 'open', target_amount: 0 })],
      [contribution({ id: 'start', goal_id: 'open', amount: 500 })],
    )
    expect(overview.completedGoals).toBe(0)
    expect(overview.activeGoals).toBe(1)
    expect(overview.rows[0]).toMatchObject({
      saved: 500,
      progress: 0,
      completed: false,
      hasTarget: false,
    })
  })

  it('keeps savings totals separate for each currency', () => {
    const goals = [
      goal({ id: 'uah', target_amount: 30_000, currency: 'UAH' }),
      goal({ id: 'usd', target_amount: 2_000, currency: 'USD' }),
      goal({ id: 'pln', target_amount: 8_000, currency: 'PLN' }),
    ]
    const contributions = [
      contribution({ id: 'uah-saved', goal_id: 'uah', amount: 12_000 }),
      contribution({ id: 'usd-saved', goal_id: 'usd', amount: 1_000 }),
      contribution({ id: 'pln-saved', goal_id: 'pln', amount: 2_000 }),
    ]

    const overview = savingsOverview(goals, contributions)
    expect(overview.currencies.map((item) => item.currency)).toEqual([
      'PLN',
      'USD',
      'UAH',
    ])
    expect(overview.currencies.map((item) => item.saved)).toEqual([
      2_000, 1_000, 12_000,
    ])
  })
})
