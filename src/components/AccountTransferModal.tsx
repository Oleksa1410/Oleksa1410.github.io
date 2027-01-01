import { useEffect, useId, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, StickyNote } from 'lucide-react'
import { accountBalance, sortAccounts } from '../lib/accounts'
import { currencySymbol, formatCurrency } from '../lib/currency'
import { todayISO } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { parseAmount } from '../lib/format'
import { useData } from '../state/DataContext'
import { Modal } from './Modal'
import { useToast } from './Toast'

interface AccountTransferModalProps {
  open: boolean
  onClose: () => void
  defaultFromId?: string | null
}

export function AccountTransferModal({
  open,
  onClose,
  defaultFromId,
}: AccountTransferModalProps) {
  const { accounts, accountEntries, addAccountTransfer } = useData()
  const { push } = useToast()
  const ids = useId()
  const [fromId, setFromId] = useState('')
  const [toId, setToId] = useState('')
  const [amount, setAmount] = useState('')
  const [toAmount, setToAmount] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const orderedAccounts = useMemo(() => sortAccounts(accounts), [accounts])
  const fromAccount = accounts.find((account) => account.id === fromId)
  const toAccount = accounts.find((account) => account.id === toId)
  const sameCurrency = fromAccount?.currency === toAccount?.currency
  const balances = useMemo(
    () => new Map(orderedAccounts.map((account) => [
      account.id,
      accountBalance(account, accountEntries),
    ])),
    [accountEntries, orderedAccounts],
  )

  useEffect(() => {
    if (!open) return
    const ordered = sortAccounts(accounts)
    const preferredFrom = ordered.find((account) => account.id === defaultFromId)
    const nextFrom = preferredFrom ?? ordered[0]
    const nextTo =
      ordered.find((account) => account.id !== nextFrom?.id) ?? ordered[0]
    setFromId(nextFrom?.id ?? '')
    setToId(nextTo?.id ?? '')
    setAmount('')
    setToAmount('')
    setDate(todayISO())
    setNote('')
    setBusy(false)
    setError(null)
  }, [accounts, defaultFromId, open])

  useEffect(() => {
    if (!sameCurrency) return
    setToAmount(amount)
  }, [amount, sameCurrency])

  const handleFromChange = (nextFromId: string) => {
    setFromId(nextFromId)
    if (toId === nextFromId) {
      const nextTo = orderedAccounts.find((account) => account.id !== nextFromId)
      setToId(nextTo?.id ?? '')
    }
  }

  const handleClose = () => {
    if (busy) return
    onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (!fromAccount || !toAccount) {
      setError('Оберіть рахунок-джерело та рахунок-отримувач.')
      return
    }
    if (fromAccount.id === toAccount.id) {
      setError('Оберіть два різні рахунки.')
      return
    }
    const parsedFrom = parseAmount(amount)
    if (!Number.isFinite(parsedFrom) || parsedFrom <= 0) {
      setError('Вкажіть суму переказу більшу за нуль.')
      return
    }
    const parsedTo = sameCurrency ? parsedFrom : parseAmount(toAmount)
    if (!Number.isFinite(parsedTo) || parsedTo <= 0) {
      setError('Вкажіть суму зарахування більшу за нуль.')
      return
    }
    if (parsedFrom > 9_999_999_999.99 || parsedTo > 9_999_999_999.99) {
      setError('Сума переказу завелика.')
      return
    }

    setBusy(true)
    try {
      await addAccountTransfer({
        from_account_id: fromAccount.id,
        to_account_id: toAccount.id,
        from_amount: Math.round(parsedFrom * 100) / 100,
        to_amount: Math.round(parsedTo * 100) / 100,
        occurred_on: date,
        note: note.trim(),
      })
      push('Переказ створено')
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
      title="Переказ між рахунками"
      subtitle="Переказ не створює доходу чи витрати в бюджеті — він лише змінює залишки обраних рахунків."
      size="md"
      closeOnBackdrop={!busy}
    >
      {orderedAccounts.length < 2 ? (
        <div className="empty-state">
          <p>Для переказу потрібно щонайменше два рахунки.</p>
          <button type="button" className="btn btn-secondary" onClick={handleClose}>
            Закрити
          </button>
        </div>
      ) : (
        <form
          className="form-grid"
          onSubmit={(event) => void handleSubmit(event)}
        >
          <div className="form-row">
            <div className="field">
              <label htmlFor={`${ids}-from`}>З рахунку</label>
              <select
                id={`${ids}-from`}
                value={fromId}
                onChange={(event) => handleFromChange(event.target.value)}
                required
              >
                {orderedAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} · {account.currency}
                  </option>
                ))}
              </select>
              {fromAccount && (
                <p className="form-hint">
                  Зараз: {formatCurrency(balances.get(fromAccount.id) ?? 0, fromAccount.currency)}
                </p>
              )}
            </div>
            <div className="field">
              <label htmlFor={`${ids}-to`}>На рахунок</label>
              <select
                id={`${ids}-to`}
                value={toId}
                onChange={(event) => setToId(event.target.value)}
                required
              >
                {orderedAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name} · {account.currency}
                  </option>
                ))}
              </select>
              {toAccount && (
                <p className="form-hint">
                  Зараз: {formatCurrency(balances.get(toAccount.id) ?? 0, toAccount.currency)}
                </p>
              )}
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor={`${ids}-amount`}>
                {sameCurrency
                  ? 'Сума'
                  : `Списати з рахунку (${fromAccount?.currency ?? ''})`}
              </label>
              <div className="input-with-icon amount-input">
                <span className="amount-prefix">
                  {currencySymbol(fromAccount?.currency ?? 'PLN')}
                </span>
                <input
                  id={`${ids}-amount`}
                  type="text"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="0,00"
                  autoComplete="off"
                  autoFocus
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
          </div>

          {!sameCurrency && (
            <div className="field">
              <label htmlFor={`${ids}-to-amount`}>
                Зарахувати на рахунок ({toAccount?.currency ?? ''})
              </label>
              <div className="input-with-icon amount-input">
                <span className="amount-prefix">
                  {currencySymbol(toAccount?.currency ?? 'PLN')}
                </span>
                <input
                  id={`${ids}-to-amount`}
                  type="text"
                  inputMode="decimal"
                  value={toAmount}
                  onChange={(event) => setToAmount(event.target.value)}
                  placeholder="0,00"
                  autoComplete="off"
                />
              </div>
              <p className="form-hint">
                Якщо банк конвертує валюту, вкажіть фактичну суму зарахування.
              </p>
            </div>
          )}

          {fromAccount && !sameCurrency && amount.trim() !== '' && (
            <p className="form-hint">
              Після переказу: {fromAccount.name} —{' '}
              {formatCurrency(
                (balances.get(fromAccount.id) ?? 0) -
                  (Number.isFinite(parseAmount(amount)) ? parseAmount(amount) : 0),
                fromAccount.currency,
              )}
            </p>
          )}

          {fromAccount &&
            toAccount &&
            sameCurrency &&
            amount.trim() !== '' &&
            Number.isFinite(parseAmount(amount)) &&
            parseAmount(amount) > (balances.get(fromAccount.id) ?? 0) && (
              <p className="form-hint">
                Сума перевищує поточний залишок: після переказу баланс рахунку
                стане від’ємним.
              </p>
            )}

          <div className="field">
            <label htmlFor={`${ids}-note`}>
              <StickyNote size={14} aria-hidden="true" /> Коментар
            </label>
            <textarea
              id={`${ids}-note`}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Необов’язково: наприклад, переказ на картку Monobank"
              rows={2}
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
              {busy ? 'Виконуємо…' : 'Переказати'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}
