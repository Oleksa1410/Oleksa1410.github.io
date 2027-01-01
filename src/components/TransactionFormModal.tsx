import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  StickyNote,
  Tags,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { BASE_CURRENCY, currencySymbol } from '../lib/currency'
import { todayISO } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { formatAmountInput, parseAmount } from '../lib/format'
import { useData } from '../state/DataContext'
import type { Transaction, TxKind } from '../lib/types'
import { Modal } from './Modal'
import { useToast } from './Toast'

interface TransactionFormModalProps {
  open: boolean
  onClose: () => void
  transaction?: Transaction | null
  initialDate?: string
  onSaved?: () => void
}

export function TransactionFormModal({
  open,
  onClose,
  transaction,
  initialDate,
  onSaved,
}: TransactionFormModalProps) {
  const { categories, addTransaction, updateTransaction } = useData()
  const { push } = useToast()
  const [type, setType] = useState<TxKind>('expense')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setType(transaction?.type ?? 'expense')
    setAmount(transaction ? formatAmountInput(transaction.amount) : '')
    setCategoryId(transaction?.category_id ?? '')
    setDate(transaction?.occurred_on ?? initialDate ?? todayISO())
    setNote(transaction?.note ?? '')
    setError(null)
    setBusy(false)
  }, [open, transaction, initialDate])

  const options = useMemo(
    () =>
      categories.filter(
        (category) =>
          category.kind === type &&
          (!category.archived || category.id === categoryId),
      ),
    [categories, categoryId, type],
  )

  useEffect(() => {
    if (!open) return
    if (options.some((category) => category.id === categoryId)) return
    const firstActive = options.find((category) => !category.archived)
    setCategoryId(firstActive?.id ?? '')
  }, [categoryId, open, options])

  const switchType = (next: TxKind) => {
    setType(next)
    const first = categories.find(
      (category) => category.kind === next && !category.archived,
    )
    setCategoryId(first?.id ?? '')
    setError(null)
  }

  const handleClose = () => {
    if (busy) return
    onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const parsedAmount = parseAmount(amount)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Введіть суму більшу за нуль.')
      return
    }
    if (!categoryId) {
      setError('Оберіть категорію.')
      return
    }
    if (!date) {
      setError('Вкажіть дату операції.')
      return
    }

    setBusy(true)
    const input = {
      type,
      amount: Math.round(parsedAmount * 100) / 100,
      category_id: categoryId,
      occurred_on: date,
      note,
    }
    try {
      if (transaction) {
        await updateTransaction(transaction.id, input)
        push('Зміни збережено')
      } else {
        await addTransaction(input)
        push(type === 'income' ? 'Дохід додано' : 'Витрату додано')
      }
      onSaved?.()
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
      title={transaction ? 'Редагувати операцію' : 'Нова операція'}
      subtitle={
        transaction
          ? 'Оновіть суму, категорію або дату.'
          : 'Дохід або витрата одразу з’явиться у спільному бюджеті.'
      }
      closeOnBackdrop={!busy}
    >
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <div className="type-toggle" role="group" aria-label="Тип операції">
          <button
            type="button"
            className={type === 'expense' ? 'active type-expense' : 'type-expense'}
            onClick={() => switchType('expense')}
            aria-pressed={type === 'expense'}
          >
            <ArrowDownLeft size={17} />
            Витрата
          </button>
          <button
            type="button"
            className={type === 'income' ? 'active type-income' : 'type-income'}
            onClick={() => switchType('income')}
            aria-pressed={type === 'income'}
          >
            <ArrowUpRight size={17} />
            Дохід
          </button>
        </div>

        <div className="field">
          <label htmlFor="transaction-amount">Сума</label>
          <div className="input-with-icon amount-input">
            <span className="amount-prefix">
              {currencySymbol(BASE_CURRENCY)}
            </span>
            <input
              id="transaction-amount"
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

        <div className="form-row">
          <div className="field">
            <label htmlFor="transaction-category">
              <Tags size={14} aria-hidden="true" /> Категорія
            </label>
            <select
              id="transaction-category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              disabled={options.length === 0}
              required
            >
              {options.length === 0 && <option value="">Немає категорій</option>}
              {options.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.icon} {category.name}
                  {category.archived ? ' (архів)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="transaction-date">
              <CalendarDays size={14} aria-hidden="true" /> Дата
            </label>
            <input
              id="transaction-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="transaction-note">
            <StickyNote size={14} aria-hidden="true" /> Коментар
          </label>
          <textarea
            id="transaction-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Необов’язково: магазин, деталі, для кого"
            rows={3}
            maxLength={500}
          />
        </div>

        {options.length === 0 && (
          <p className="form-hint">
            Для цього типу ще немає категорій.{' '}
            <Link to="/categories" onClick={onClose}>
              Додати категорію
            </Link>
          </p>
        )}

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
            {busy ? 'Зберігаємо…' : transaction ? 'Зберегти зміни' : 'Додати операцію'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
