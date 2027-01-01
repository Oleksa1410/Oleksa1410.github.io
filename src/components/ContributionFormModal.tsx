import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  StickyNote,
} from 'lucide-react'
import {
  BASE_CURRENCY,
  currencySymbol,
  formatCurrency,
} from '../lib/currency'
import { todayISO } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { parseAmount } from '../lib/format'
import { savedForGoal } from '../lib/savings'
import { useData } from '../state/DataContext'
import type { SavingsFlow, SavingsGoal } from '../lib/types'
import { Modal } from './Modal'
import { useToast } from './Toast'

interface ContributionFormModalProps {
  open: boolean
  onClose: () => void
  goal: SavingsGoal | null
  initialType?: SavingsFlow
}

export function ContributionFormModal({
  open,
  onClose,
  goal,
  initialType = 'deposit',
}: ContributionFormModalProps) {
  const { addSavingsContribution, savingsContributions } = useData()
  const { push } = useToast()
  const ids = useId()
  const [type, setType] = useState<SavingsFlow>(initialType)
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const saved = goal ? savedForGoal(savingsContributions, goal.id) : 0
  const currency = goal?.currency ?? BASE_CURRENCY

  useEffect(() => {
    if (!open) return
    setType(initialType)
    setAmount('')
    setDate(todayISO())
    setNote('')
    setBusy(false)
    setError(null)
  }, [goal, initialType, open])

  if (!goal) return null

  const handleClose = () => {
    if (busy) return
    onClose()
  }

  const switchType = (next: SavingsFlow) => {
    setType(next)
    setError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const parsedAmount = parseAmount(amount)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Введіть суму більшу за нуль.')
      return
    }
    if (parsedAmount > 9_999_999_999.99) {
      setError('Сума завелика.')
      return
    }
    const rounded = Math.round(parsedAmount * 100) / 100
    if (type === 'withdrawal' && rounded > saved + 0.001) {
      setError(
        `У цій скарбничці зараз накопичено лише ${formatCurrency(saved, currency)}. Зняти більше не можна.`,
      )
      return
    }
    if (!date) {
      setError('Вкажіть дату руху коштів.')
      return
    }

    setBusy(true)
    try {
      await addSavingsContribution({
        goal_id: goal.id,
        type,
        amount: rounded,
        occurred_on: date,
        note: note.trim(),
      })
      push(
        type === 'deposit'
          ? 'Кошти додано до скарбнички'
          : 'Кошти знято зі скарбнички',
      )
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
      title={type === 'deposit' ? 'Внести кошти' : 'Зняти кошти'}
      subtitle={`Скарбничка «${goal.name}» · накопичено ${formatCurrency(saved, currency)}`}
      size="sm"
      closeOnBackdrop={!busy}
    >
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <div className="type-toggle" role="group" aria-label="Рух коштів">
          <button
            type="button"
            className={type === 'deposit' ? 'active type-income' : 'type-income'}
            onClick={() => switchType('deposit')}
            aria-pressed={type === 'deposit'}
          >
            <ArrowDownLeft size={17} />
            Внести
          </button>
          <button
            type="button"
            className={type === 'withdrawal' ? 'active type-expense' : 'type-expense'}
            onClick={() => switchType('withdrawal')}
            aria-pressed={type === 'withdrawal'}
            disabled={saved <= 0}
            title={saved <= 0 ? 'У скарбничці ще немає накопичень' : undefined}
          >
            <ArrowUpRight size={17} />
            Зняти
          </button>
        </div>

        <div className="field">
          <label htmlFor={`${ids}-amount`}>Сума</label>
          <div className="input-with-icon amount-input">
            <span className="amount-prefix">{currencySymbol(currency)}</span>
            <input
              id={`${ids}-amount`}
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0,00"
              autoFocus
              autoComplete="off"
              required
            />
          </div>
          {type === 'withdrawal' && (
            <p className="form-hint">
              Доступно до зняття:{' '}
              {formatCurrency(Math.max(saved, 0), currency)}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${ids}-date`}>
            <CalendarDays size={14} aria-hidden="true" /> Дата
          </label>
          <input
            id={`${ids}-date`}
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
          />
        </div>

        <div className="field">
          <label htmlFor={`${ids}-note`}>
            <StickyNote size={14} aria-hidden="true" /> Коментар
          </label>
          <textarea
            id={`${ids}-note`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Необов’язково: звідки кошти або на що"
            rows={3}
            maxLength={500}
          />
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
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy
              ? 'Зберігаємо…'
              : type === 'deposit'
                ? 'Внести кошти'
                : 'Зняти кошти'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
