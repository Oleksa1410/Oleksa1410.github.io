import { useMemo, useState } from 'react'
import { Pencil, Plus, Target, Trash2 } from 'lucide-react'
import { BudgetFormModal } from '../components/BudgetFormModal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState } from '../components/EmptyState'
import { MonthSwitcher } from '../components/MonthSwitcher'
import { PageHeader } from '../components/PageHeader'
import { useToast } from '../components/Toast'
import {
  budgetProgress,
  totalBudget,
  totalSpentWithBudgets,
} from '../lib/budget'
import { currentMonthKey, formatMonth } from '../lib/dates'
import { formatMoney, percent } from '../lib/format'
import { useData } from '../state/DataContext'
import type { Budget } from '../lib/types'
import { CategoryIcon } from '../components/CategoryIcon'

export function BudgetsPage() {
  const { categories, transactions, budgets, deleteBudget } = useData()
  const { push } = useToast()
  const [monthKey, setMonthKey] = useState(currentMonthKey())
  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState<Budget | null>(null)
  const [deleting, setDeleting] = useState<Budget | null>(null)

  const progress = useMemo(
    () => budgetProgress(budgets, transactions, categories, monthKey),
    [budgets, categories, monthKey, transactions],
  )
  const planned = totalBudget(progress)
  const spent = totalSpentWithBudgets(progress)
  const remaining = planned - spent
  const overallPercent = planned > 0 ? (spent / planned) * 100 : 0

  const budgetedIds = useMemo(
    () => new Set(progress.map((item) => item.budget.category_id)),
    [progress],
  )
  const canAdd = categories.some(
    (category) =>
      category.kind === 'expense' &&
      !category.archived &&
      !budgetedIds.has(category.id),
  )

  return (
    <>
      <PageHeader
        eyebrow={formatMonth(monthKey)}
        title="Бюджети"
        subtitle="Місячні ліміти за категоріями. Вони допомагають помітити перевитрати до того, як вони стануть сюрпризом."
        actions={
          <>
            <MonthSwitcher monthKey={monthKey} onChange={setMonthKey} />
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAddOpen(true)}
              disabled={!canAdd}
              title={
                canAdd
                  ? undefined
                  : 'Усі активні категорії витрат уже мають ліміт на цей місяць.'
              }
            >
              <Plus size={18} />
              Додати ліміт
            </button>
          </>
        }
      />

      <section className="summary-strip" aria-label="Підсумки бюджету">
        <div className="summary-item">
          <span>Заплановано</span>
          <strong>{formatMoney(planned)}</strong>
        </div>
        <div className="summary-item expense">
          <span>Витрачено</span>
          <strong>{formatMoney(spent)}</strong>
        </div>
        <div className={`summary-item ${remaining < 0 ? 'expense' : 'income'}`}>
          <span>{remaining < 0 ? 'Перевитрата' : 'Залишилось'}</span>
          <strong>{formatMoney(Math.abs(remaining))}</strong>
        </div>
      </section>

      {progress.length === 0 ? (
        <div className="panel">
          <EmptyState
            icon={<Target size={27} />}
            title="На цей місяць лімітів ще немає"
            text="Почніть із 3–4 найбільших категорій: продукти, житло, транспорт, розваги. Решту можна додати згодом."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setAddOpen(true)}
                disabled={!canAdd}
              >
                <Plus size={17} />
                Додати перший ліміт
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="panel budget-panel">
            <div className="budget-overall-head">
              <div>
                <span>Загальний прогрес місяця</span>
                <strong>
                  {formatMoney(spent)} із {formatMoney(planned)}
                </strong>
              </div>
              <span className={overallPercent > 100 ? 'badge badge-danger' : 'badge'}>
                {percent(overallPercent)}
              </span>
            </div>
            <div className="progress-track progress-track-lg">
              <span
                className={overallPercent > 100 ? 'progress-fill over' : 'progress-fill'}
                style={{ width: `${Math.min(100, overallPercent)}%` }}
              />
            </div>
            <p className="form-hint">
              {remaining >= 0
                ? `До кінця бюджету залишилося ${formatMoney(remaining)}.`
                : `Ви перевищили план на ${formatMoney(Math.abs(remaining))}.`}
            </p>
          </div>

          <div className="budget-cards">
            {progress.map((item) => {
              const categoryName = item.category?.name ?? 'Без категорії'
              return (
                <article
                  className={`budget-card${item.overdrawn ? ' over' : ''}`}
                  key={item.budget.id}
                >
                  <div className="budget-card-head">
                    <div className="budget-card-title">
                      <CategoryIcon category={item.category} size="md" />
                      <div>
                        <strong>{categoryName}</strong>
                        <span>
                          {item.category?.archived ? 'категорія в архіві' : 'місячний ліміт'}
                        </span>
                      </div>
                    </div>
                    <div className="budget-card-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setEditing(item.budget)}
                        aria-label={`Редагувати ліміт для ${categoryName}`}
                        title="Редагувати"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        onClick={() => setDeleting(item.budget)}
                        aria-label={`Видалити ліміт для ${categoryName}`}
                        title="Видалити"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <div className="budget-card-amounts">
                    <strong>{formatMoney(item.spent)}</strong>
                    <span>із {formatMoney(item.budget.amount)}</span>
                    <span className={item.overdrawn ? 'budget-diff over' : 'budget-diff'}>
                      {item.overdrawn
                        ? `перевищено на ${formatMoney(Math.abs(item.remaining))}`
                        : `залишилось ${formatMoney(item.remaining)}`}
                    </span>
                  </div>
                  <div className="progress-track">
                    <span
                      className={item.overdrawn ? 'progress-fill over' : 'progress-fill'}
                      style={{ width: `${Math.min(100, item.usedPercent)}%` }}
                    />
                  </div>
                  <div className="budget-card-foot">
                    <span>{percent(item.usedPercent)} ліміту використано</span>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}

      <div className="page-note">
        <Target size={16} aria-hidden="true" />
        <span>
          Ліміти стосуються лише витрат. Доходи в бюджет не входять, але
          враховуються в загальному балансі на огляді.
        </span>
      </div>

      <BudgetFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        monthKey={monthKey}
      />
      <BudgetFormModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        monthKey={monthKey}
        budget={editing}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Видалити ліміт?"
        message={
          deleting
            ? `Ліміт для категорії «${
                categories.find((category) => category.id === deleting.category_id)
                  ?.name ?? 'Без категорії'
              }» на ${formatMonth(monthKey).toLowerCase()} буде прибрано. Операції не зміняться.`
            : ''
        }
        confirmLabel="Видалити"
        onConfirm={async () => {
          if (!deleting) return
          await deleteBudget(deleting.id)
          push('Ліміт видалено')
          setDeleting(null)
        }}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}
