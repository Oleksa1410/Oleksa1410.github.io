import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowDownLeft, ArrowUpRight, CalendarDays, StickyNote } from 'lucide-react'
import { accountBalance } from '../lib/accounts'
import { currencySymbol, formatCurrency } from '../lib/currency'
import { todayISO } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { parseAmount } from '../lib/format'
import { useData } from '../state/DataContext'
import type { Account, AccountEntry } from '../lib/types'
import { Modal } from './Modal'
import { useToast } from './Toast'

type AdjustmentKind = 'deposit' | 'withdrawal'

interface AccountAdjustmentModalProps {
  open: boolean
  onClose: () => void
  account: Account | null
  entries: AccountEntry[]
}

export function AccountAdjustmentModal({
  open,
  onClose,
  account,
  entries,
}: AccountAdjustmentModalProps) {
  const { addAccountAdjustment } = useData()
  const { push } = useToast()
  const ids = useId()
  const [type, setType] = useState<AdjustmentKind>('deposit')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setType('deposit')
    setAmount('')
    setDate(todayISO())
    setNote('')
    setBusy(false)
    setError(null)
  }, [open, account])

  if (!account) return null

  const currentBalance = accountBalance(account, entries)

  const handleClose = () => {
    if (busy) return
    onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const parsed = parseAmount(amount)
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Вкажіть суму більшу за нуль.')
      return
    }
    if (parsed > 9_999_999_999.99) {
      setError('Сума завелика.')
      return
    }
    if (!date) {
      setError('Вкажіть дату руху коштів.')
      return
    }

    setBusy(true)
    try {
      const rounded = Math.round(parsed * 100) / 100
      await addAccountAdjustment({
        account_id: account.id,
        amount: type === 'deposit' ? rounded : -rounded,
        occurred_on: date,
        note: note.trim(),
      })
      push(
        type === 'deposit'
          ? 'Залишок рахунку збільшено'
          : 'Залишок рахунку зменшено',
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
      title="Коригування залишку"
      subtitle={`${account.name} · зараз ${formatCurrency(currentBalance, account.currency)}`}
      size="sm"
      closeOnBackdrop={!busy}
    >
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <div className="type-toggle" role="group" aria-label="Тип коригування">
          <button
            type="button"
            className={type === 'deposit' ? 'active type-income' : 'type-income'}
            onClick={() => setType('deposit')}
            aria-pressed={type === 'deposit'}
          >
            <ArrowDownLeft size={17} />
            Додати
          </button>
          <button
            type="button"
            className={
              type === 'withdrawal' ? 'active type-expense' : 'type-expense'
            }
            onClick={() => setType('withdrawal')}
            aria-pressed={type === 'withdrawal'}
          >
            <ArrowUpRight size={17} />
            Списати
          </button>
        </div>

        <div className="field">
          <label htmlFor={`${ids}-amount`}>Сума</label>
          <div className="input-with-icon amount-input">
            <span className="amount-prefix">
              {currencySymbol(account.currency)}
            </span>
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
            placeholder="Необов’язково: наприклад, зарплата або оплата карткою"
            rows={3}
            maxLength={500}
          />
        </div>

        <p className="form-hint">
          Це ручна зміна залишку рахунку. Вона не створює доходу чи витрати в
          бюджеті.
        </p>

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
            {busy ? 'Зберігаємо…' : 'Зберегти'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
