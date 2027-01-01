import { useMemo, useState } from 'react'
import {
  CalendarClock,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react'
import { CategoryIcon } from '../components/CategoryIcon'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ContributionFormModal } from '../components/ContributionFormModal'
import { EmptyState } from '../components/EmptyState'
import { GoalFormModal } from '../components/GoalFormModal'
import { PageHeader } from '../components/PageHeader'
import { SavingsEquivalentPanel } from '../components/SavingsEquivalent'
import { useToast } from '../components/Toast'
import {
  BASE_CURRENCY,
  CURRENCY_META,
  formatCurrency,
} from '../lib/currency'
import { formatDate, formatDay, todayISO } from '../lib/dates'
import { percent } from '../lib/format'
import { pluralizeUk } from '../lib/plural'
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
  const deletedContributionCurrency = contributionToDelete
    ? goalsById.get(contributionToDelete.goal_id)?.currency ?? BASE_CURRENCY
    : BASE_CURRENCY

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
    push('Скарбничку видалено')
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
        title="Скарбнички"
        subtitle="Відкладайте кошти на конкретні речі у злотих, євро, доларах або гривнях — і бачте, скільки вже зібрано."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openGoalForm(null)}
          >
            <Plus size={18} />
            Додати скарбничку
          </button>
        }
      />

      <SavingsEquivalentPanel currencies={overview.currencies} />

      {overview.currencies.length > 0 && (
        <section
          className="savings-currency-grid"
          aria-label="Підсумки за валютами"
        >
          {overview.currencies.map((item) => (
            <article
              className="panel savings-currency-card"
              key={item.currency}
            >
              <div className="savings-currency-head">
                <span className="savings-currency-code">
                  {item.currency}
                </span>
                <span className="savings-currency-name">
                  {CURRENCY_META[item.currency].name}
                </span>
                <span className="badge">
                  {pluralizeUk(
                    item.activeGoals,
                    'активна',
                    'активні',
                    'активних',
                  )}{' '}
                  · {item.completedGoals} заповнено
                </span>
              </div>
              <div className="savings-currency-value">
                <strong>{formatCurrency(item.saved, item.currency)}</strong>
                {item.target > 0 && (
                  <span>з {formatCurrency(item.target, item.currency)}</span>
                )}
              </div>
              {item.target > 0 ? (
                <>
                  <div className="progress-track">
                    <span
                      className="progress-fill"
                      style={{ width: `${Math.min(100, item.progress)}%` }}
                    />
                  </div>
                  <div className="savings-currency-foot">
                    <span>{percent(item.progress)}</span>
                    <span>
                      Залишилось{' '}
                      {formatCurrency(item.remaining, item.currency)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="savings-currency-foot">
                  <span>Без цільової суми</span>
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      {overview.rows.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<PiggyBank size={24} />}
            title="Скарбничок ще немає"
            text="Створіть скарбничку для відпустки, техніки, подушки безпеки або будь-чого іншого. Потім додавайте внески й дивіться, як наближаєтеся до суми."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openGoalForm(null)}
              >
                <Plus size={17} />
                Створити першу скарбничку
              </button>
            }
          />
        </div>
      ) : (
        <section className="savings-grid" aria-label="Скарбнички">
          {overview.rows.map((row) => {
            const {
              goal,
              saved,
              remaining,
              over,
              progress,
              completed,
              hasTarget,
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
                      <em>{goal.currency}</em>
                    </span>
                  </div>
                  <div className="savings-card-tools">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => openGoalForm(goal)}
                      aria-label={`Редагувати скарбничку ${goal.name}`}
                      title="Редагувати"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn icon-btn-danger"
                      onClick={() => setGoalToDelete(goal)}
                      aria-label={`Видалити скарбничку ${goal.name}`}
                      title="Видалити"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {goal.note && <p className="savings-note">{goal.note}</p>}

                <div className="savings-amounts">
                  <strong>{formatCurrency(saved, goal.currency)}</strong>
                  {hasTarget && (
                    <span>
                      з {formatCurrency(goal.target_amount, goal.currency)}
                    </span>
                  )}
                </div>

                {hasTarget && (
                  <div className="progress-track savings-progress-track">
                    <span
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, progress)}%`,
                        background: goal.color,
                      }}
                    />
                  </div>
                )}

                <div className="savings-foot">
                  {hasTarget ? (
                    <>
                      <span>{percent(progress)}</span>
                      {completed ? (
                        <span className="badge badge-success">
                          Скарбничку заповнено
                          {over > 0
                            ? ` · +${formatCurrency(over, goal.currency)}`
                            : ''}
                        </span>
                      ) : (
                        <span className="savings-remaining">
                          Ще{' '}
                          {formatCurrency(
                            Math.max(remaining, 0),
                            goal.currency,
                          )}
                        </span>
                      )}
                    </>
                  ) : (
                    <span>Без цільової суми</span>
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
          Внески у скарбнички — це окремий облік відкладених коштів. Вони не
          змінюють доходи й витрати місяця. Підсумки за кожною валютою
          показуються окремо, а загальний еквівалент — за курсом NBP.
        </span>
      </div>

      {history.length > 0 && (
        <section className="panel savings-history">
          <div className="panel-head">
            <div>
              <h2>Історія рухів</h2>
              <p>
                Усі внески та зняття зі скарбничок — від найсвіжіших.
              </p>
            </div>
            <span className="badge">
              {pluralizeUk(history.length, 'рух', 'рухи', 'рухів')}
            </span>
          </div>
          <div className="savings-history-list">
            {history.map((item) => {
              const goal = goalsById.get(item.goal_id)
              const currency = goal?.currency ?? BASE_CURRENCY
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
                    <strong>{goal?.name ?? 'Видалена скарбничка'}</strong>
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
                      ? formatCurrency(item.amount, currency, {
                          sign: 'always',
                        })
                      : formatCurrency(-item.amount, currency)}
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
        title="Видалити скарбничку?"
        message={
          goalToDelete
            ? `Скарбничку «${goalToDelete.name}» та всю її історію рухів буде видалено. Цю дію не можна скасувати.`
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
            ? `Рух на ${formatCurrency(contributionToDelete.amount, deletedContributionCurrency)} від ${formatDay(contributionToDelete.occurred_on)} буде видалено. Суму скарбнички буде перераховано.`
            : ''
        }
        confirmLabel="Видалити"
        onConfirm={handleDeleteContribution}
        onClose={() => setContributionToDelete(null)}
      />
    </>
  )
}
