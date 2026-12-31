import { useMemo, useState } from 'react'
import {
  CalendarClock,
  Flag,
  Pencil,
  PiggyBank,
  Plus,
  Target,
  Trash2,
  Wallet,
} from 'lucide-react'
import { CategoryIcon } from '../components/CategoryIcon'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ContributionFormModal } from '../components/ContributionFormModal'
import { EmptyState } from '../components/EmptyState'
import { GoalFormModal } from '../components/GoalFormModal'
import { PageHeader } from '../components/PageHeader'
import { useToast } from '../components/Toast'
import { formatDate, formatDay, todayISO } from '../lib/dates'
import { formatMoney, percent } from '../lib/format'
import { savingsOverview, sortSavingsContributions } from '../lib/savings'
import type {
  SavingsContribution,
  SavingsFlow,
  SavingsGoal,
} from '../lib/types'
import { useData } from '../state/DataContext'

interface ContributionIntent {
  goal: SavingsGoal
  type: SavingsFlow
}

export function SavingsPage() {
  const {
    savingsGoals,
    savingsContributions,
    deleteSavingsGoal,
    deleteSavingsContribution,
  } = useData()
  const { push } = useToast()

  const [goalFormOpen, setGoalFormOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null)
  const [contribution, setContribution] =
    useState<ContributionIntent | null>(null)
  const [goalToDelete, setGoalToDelete] = useState<SavingsGoal | null>(null)
  const [contributionToDelete, setContributionToDelete] =
    useState<SavingsContribution | null>(null)

  const overview = useMemo(
    () => savingsOverview(savingsGoals, savingsContributions),
    [savingsContributions, savingsGoals],
  )
  const history = useMemo(
    () => sortSavingsContributions(savingsContributions),
    [savingsContributions],
  )
  const goalsById = useMemo(
    () => new Map(savingsGoals.map((goal) => [goal.id, goal])),
    [savingsGoals],
  )

  const today = todayISO()

  const openGoalForm = (goal: SavingsGoal | null) => {
    setEditingGoal(goal)
    setGoalFormOpen(true)
  }

  const closeGoalForm = () => {
    setGoalFormOpen(false)
    setEditingGoal(null)
  }

  const handleDeleteGoal = async () => {
    if (!goalToDelete) return
    await deleteSavingsGoal(goalToDelete.id)
    push('Ціль видалено')
  }

  const handleDeleteContribution = async () => {
    if (!contributionToDelete) return
    await deleteSavingsContribution(contributionToDelete.id)
    push('Рух коштів видалено')
  }

  return (
    <>
      <PageHeader
        eyebrow="Накопичення"
        title="Цілі"
        subtitle="Відкладайте кошти на конкретні речі й бачте, скільки вже зібрано до кожної цілі."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openGoalForm(null)}
          >
            <Plus size={18} />
            Додати ціль
          </button>
        }
      />

      {overview.totalGoals > 0 && (
        <section className="summary-strip" aria-label="Підсумки накопичень">
          <div className="summary-item income">
            <span className="summary-icon" aria-hidden="true">
              <PiggyBank size={18} />
            </span>
            <div>
              <span>Відкладено</span>
              <strong>{formatMoney(overview.saved)}</strong>
            </div>
          </div>
          <div className="summary-item">
            <span className="summary-icon" aria-hidden="true">
              <Flag size={18} />
            </span>
            <div>
              <span>Загальна ціль</span>
              <strong>{formatMoney(overview.target)}</strong>
            </div>
          </div>
          <div className="summary-item expense">
            <span className="summary-icon" aria-hidden="true">
              <Target size={18} />
            </span>
            <div>
              <span>Залишилось зібрати</span>
              <strong>{formatMoney(overview.remaining)}</strong>
            </div>
          </div>
          <div className="summary-item">
            <span className="summary-icon" aria-hidden="true">
              <CalendarClock size={18} />
            </span>
            <div>
              <span>Досягнуті цілі</span>
              <strong>
                {overview.completedGoals} / {overview.totalGoals}
              </strong>
            </div>
          </div>
        </section>
      )}

      {overview.rows.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<PiggyBank size={24} />}
            title="Цілей ще немає"
            text="Створіть ціль для відпустки, техніки, подушки безпеки або будь-чого іншого. Потім додавайте внески й дивіться, як наближаєтеся до суми."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openGoalForm(null)}
              >
                <Plus size={17} />
                Створити першу ціль
              </button>
            }
          />
        </div>
      ) : (
        <section className="savings-grid" aria-label="Цілі накопичення">
          {overview.rows.map((row) => {
            const {
              goal,
              saved,
              remaining,
              over,
              progress,
              completed,
            } = row
            const overdue = Boolean(
              goal.target_date && !completed && goal.target_date < today,
            )
            const deadline = goal.target_date
              ? overdue
                ? `Термін минув · ${formatDate(goal.target_date)}`
                : `До ${formatDate(goal.target_date)}`
              : 'Без дедлайну'

            return (
              <article
                className={`savings-card${completed ? ' savings-card-completed' : ''}`}
                key={goal.id}
              >
                <div className="savings-card-head">
                  <CategoryIcon
                    category={{ icon: goal.icon, color: goal.color }}
                    size="lg"
                  />
                  <div className="savings-card-title">
                    <h3>{goal.name}</h3>
                    <span className={overdue ? 'overdue' : ''}>
                      <CalendarClock size={13} aria-hidden="true" />
                      {deadline}
                    </span>
                  </div>
                  <div className="savings-card-tools">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => openGoalForm(goal)}
                      aria-label={`Редагувати ціль ${goal.name}`}
                      title="Редагувати"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      onClick={() => setGoalToDelete(goal)}
                      aria-label={`Видалити ціль ${goal.name}`}
                      title="Видалити"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {goal.note && <p className="savings-note">{goal.note}</p>}

                <div className="savings-amounts">
                  <strong>{formatMoney(saved)}</strong>
                  <span>з {formatMoney(goal.target_amount)}</span>
                </div>

                <div className="progress-track savings-progress-track">
                  <span
                    className="progress-fill"
                    style={{
                      width: `${Math.min(100, progress)}%`,
                      background: goal.color,
                    }}
                  />
                </div>

                <div className="savings-foot">
                  <span>{percent(progress)}</span>
                  {completed ? (
                    <span className="badge badge-success">
                      Ціль досягнута
                      {over > 0 ? ` · +${formatMoney(over)}` : ''}
                    </span>
                  ) : (
                    <span className="savings-remaining">
                      Ще {formatMoney(Math.max(remaining, 0))}
                    </span>
                  )}
                </div>

                <div className="savings-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      setContribution({ goal, type: 'deposit' })
                    }
                  >
                    <Plus size={15} />
                    Внести
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setContribution({ goal, type: 'withdrawal' })
                    }
                    disabled={saved <= 0}
                  >
                    Зняти
                  </button>
                </div>
              </article>
            )
          })}
        </section>
      )}

      <div className="page-note savings-note">
        <Wallet size={16} aria-hidden="true" />
        <span>
          Внески в цілі — це окремий облік відкладених коштів. Вони не
          змінюють доходи й витрати місяця; ви завжди бачите, скільки
          залишилося до кожної цілі.
        </span>
      </div>

      {history.length > 0 && (
        <section className="panel savings-history">
          <div className="panel-head">
            <div>
              <h2>Історія рухів</h2>
              <p>Усі внески та зняття за цілями — від найсвіжіших.</p>
            </div>
            <span className="badge">
              {history.length} {history.length === 1 ? 'рух' : 'рухів'}
            </span>
          </div>
          <div className="savings-history-list">
            {history.map((item) => {
              const goal = goalsById.get(item.goal_id)
              return (
                <div className="savings-history-row" key={item.id}>
                  <CategoryIcon
                    category={
                      goal
                        ? { icon: goal.icon, color: goal.color }
                        : { icon: '🎯', color: '#8D99AE' }
                    }
                    size="sm"
                  />
                  <div className="savings-history-copy">
                    <strong>{goal?.name ?? 'Видалена ціль'}</strong>
                    <span>
                      {formatDay(item.occurred_on)}
                      {item.note ? ` · ${item.note}` : ''}
                    </span>
                  </div>
                  <strong
                    className={
                      item.type === 'deposit'
                        ? 'money money-income'
                        : 'money money-expense'
                    }
                  >
                    {item.type === 'deposit'
                      ? formatMoney(item.amount, { sign: 'always' })
                      : formatMoney(-item.amount)}
                  </strong>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => setContributionToDelete(item)}
                    aria-label={`Видалити рух коштів ${goal?.name ?? ''}`}
                    title="Видалити рух"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <GoalFormModal
        open={goalFormOpen}
        goal={editingGoal}
        onClose={closeGoalForm}
      />

      <ContributionFormModal
        open={contribution !== null}
        goal={contribution?.goal ?? null}
        initialType={contribution?.type}
        onClose={() => setContribution(null)}
      />

      <ConfirmDialog
        open={goalToDelete !== null}
        title="Видалити ціль?"
        message={
          goalToDelete
            ? `Ціль «${goalToDelete.name}» та всю її історію рухів буде видалено. Цю дію не можна скасувати.`
            : ''
        }
        confirmLabel="Видалити"
        onConfirm={handleDeleteGoal}
        onClose={() => setGoalToDelete(null)}
      />

      <ConfirmDialog
        open={contributionToDelete !== null}
        title="Видалити рух коштів?"
        message={
          contributionToDelete
            ? `Рух на ${formatMoney(contributionToDelete.amount)} від ${formatDay(contributionToDelete.occurred_on)} буде видалено. Сума цілі перерахується.`
            : ''
        }
        confirmLabel="Видалити"
        onConfirm={handleDeleteContribution}
        onClose={() => setContributionToDelete(null)}
      />
    </>
  )
}
