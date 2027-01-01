import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { BASE_CURRENCY, currencySymbol } from '../lib/currency'
import { formatMonth } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { formatAmountInput, parseAmount } from '../lib/format'
import { useData } from '../state/DataContext'
import type { Budget } from '../lib/types'
import { Modal } from './Modal'
import { useToast } from './Toast'

interface BudgetFormModalProps {
  open: boolean
  onClose: () => void
  monthKey: string
  budget?: Budget | null
}

export function BudgetFormModal({
  open,
  onClose,
  monthKey,
  budget,
}: BudgetFormModalProps) {
  const { categories, budgets, saveBudget } = useData()
  const { push } = useToast()
  const [categoryId, setCategoryId] = useState('')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const options = useMemo(() => {
    const budgeted = new Set(
      budgets
        .filter((item) => item.month.startsWith(monthKey))
        .map((item) => item.category_id),
    )
    return categories.filter((category) => {
      if (category.kind !== 'expense') return false
      if (budget?.category_id === category.id) return true
      if (category.archived) return false
      return !budgeted.has(category.id)
    })
  }, [budget?.category_id, budgets, categories, monthKey])

  useEffect(() => {
    if (!open) return
    setCategoryId(budget?.category_id ?? '')
    setAmount(budget ? formatAmountInput(budget.amount) : '')
    setError(null)
    setBusy(false)
  }, [open, budget])

  useEffect(() => {
    if (!open) return
    if (options.some((category) => category.id === categoryId)) return
    setCategoryId(options[0]?.id ?? '')
  }, [categoryId, open, options])

  const handleClose = () => {
    if (busy) return
    onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const parsed = parseAmount(amount)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Введіть ліміт більший за нуль.')
      return
    }
    if (!categoryId) {
      setError('Оберіть категорію.')
      return
    }

    setBusy(true)
    try {
      await saveBudget(
        categoryId,
        monthKey,
        Math.round(parsed * 100) / 100,
      )
      push(budget ? 'Ліміт оновлено' : 'Ліміт додано')
      onClose()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={budget ? 'Редагувати ліміт' : 'Додати ліміт'}
      subtitle={`${formatMonth(monthKey)} · ліміт діє лише для витрат`}
      size="sm"
      closeOnBackdrop={!busy}
    >
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <div className="field">
          <label htmlFor="budget-category">Категорія</label>
          <select
            id="budget-category"
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            disabled={Boolean(budget) || options.length === 0}
            required
          >
            {options.length === 0 && <option value="">Немає доступних категорій</option>}
            {options.map((category) => (
              <option key={category.id} value={category.id}>
                {category.icon} {category.name}
              </option>
            ))}
          </select>
          {options.length === 0 && (
            <p className="form-hint">
              Усі активні категорії витрат уже мають ліміт на цей місяць.
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="budget-amount">Ліміт на місяць</label>
          <div className="input-with-icon amount-input">
            <span className="amount-prefix">
              {currencySymbol(BASE_CURRENCY)}
            </span>
            <input
              id="budget-amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0,00"
              autoFocus
              autoComplete="off"
            />
          </div>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <div className="modal-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleClose}
            disabled={busy}
          >
            Скасувати
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={busy || options.length === 0}
          >
            {busy ? 'Зберігаємо…' : budget ? 'Зберегти ліміт' : 'Додати ліміт'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
