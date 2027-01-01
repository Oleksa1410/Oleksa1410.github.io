import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { CreditCard, Landmark, Wallet } from 'lucide-react'
import {
  BASE_CURRENCY,
  CURRENCY_CODES,
  CURRENCY_META,
  currencySymbol,
} from '../lib/currency'
import { ACCOUNT_KIND_LABELS, ACCOUNT_KIND_OPTIONS } from '../lib/accounts'
import { errorMessage } from '../lib/errors'
import { formatAmountInput, parseAmount } from '../lib/format'
import { useData } from '../state/DataContext'
import type { Account, AccountKind, CurrencyCode } from '../lib/types'
import { Modal } from './Modal'
import { useToast } from './Toast'

interface AccountFormModalProps {
  open: boolean
  onClose: () => void
  account?: Account | null
}

export function AccountFormModal({
  open,
  onClose,
  account,
}: AccountFormModalProps) {
  const { addAccount, updateAccount, accountEntries } = useData()
  const { push } = useToast()
  const ids = useId()
  const [name, setName] = useState('')
  const [bank, setBank] = useState('')
  const [kind, setKind] = useState<AccountKind>('bank')
  const [currency, setCurrency] = useState<CurrencyCode>(BASE_CURRENCY)
  const [openingBalance, setOpeningBalance] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName(account?.name ?? '')
    setBank(account?.bank ?? '')
    setKind(account?.kind ?? 'bank')
    setCurrency(account?.currency ?? BASE_CURRENCY)
    setOpeningBalance(
      account ? formatAmountInput(account.opening_balance) : '',
    )
    setBusy(false)
    setError(null)
  }, [account, open])

  const currencyLocked = Boolean(
    account && accountEntries.some((entry) => entry.account_id === account.id),
  )

  const handleClose = () => {
    if (busy) return
    onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const trimmed = name.trim()
    if (!trimmed) {
      setError('Введіть назву рахунку.')
      return
    }
    if (trimmed.length > 80) {
      setError('Назва має бути не довшою за 80 символів.')
      return
    }
    if (bank.trim().length > 80) {
      setError('Назва банку має бути не довшою за 80 символів.')
      return
    }

    const balanceText = openingBalance.trim()
    const parsedBalance = balanceText === '' ? 0 : parseAmount(balanceText)
    if (balanceText !== '' && !Number.isFinite(parsedBalance)) {
      setError('Вкажіть залишок числом.')
      return
    }
    if (Math.abs(parsedBalance) > 9_999_999_999.99) {
      setError('Залишок завеликий.')
      return
    }

    setBusy(true)
    try {
      const input = {
        name: trimmed,
        bank: bank.trim(),
        kind,
        currency,
        opening_balance: Math.round(parsedBalance * 100) / 100,
      }
      if (account) {
        await updateAccount(account.id, input)
        push('Рахунок оновлено')
      } else {
        await addAccount(input)
        push('Рахунок додано')
      }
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
      title={account ? 'Редагувати рахунок' : 'Новий рахунок'}
      subtitle={
        account
          ? 'Змініть назву, банк або залишок. Валюту не можна змінити, якщо по рахунку вже є рухи.'
          : 'Додайте банківський рахунок, картку або готівку. Залишок можна вказати одразу.'
      }
      size="md"
      closeOnBackdrop={!busy}
    >
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <div className="category-preview">
          <span className="account-preview-icon" aria-hidden="true">
            {kind === 'cash' ? (
              <Wallet size={26} />
            ) : kind === 'card' ? (
              <CreditCard size={26} />
            ) : (
              <Landmark size={26} />
            )}
          </span>
          <div>
            <strong>{name.trim() || 'Новий рахунок'}</strong>
            <span>
              {bank.trim() || ACCOUNT_KIND_LABELS[kind]} · {currency}
            </span>
          </div>
        </div>

        <div className="field">
          <label htmlFor={`${ids}-name`}>Назва</label>
          <input
            id={`${ids}-name`}
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Наприклад, Основна картка"
            maxLength={80}
            autoFocus
            required
          />
        </div>

        <div className="field">
          <label htmlFor={`${ids}-bank`}>Банк або каса</label>
          <input
            id={`${ids}-bank`}
            type="text"
            value={bank}
            onChange={(event) => setBank(event.target.value)}
            placeholder="Наприклад, PKO BP, Monobank"
            maxLength={80}
          />
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor={`${ids}-kind`}>Тип</label>
            <select
              id={`${ids}-kind`}
              value={kind}
              onChange={(event) => setKind(event.target.value as AccountKind)}
            >
              {ACCOUNT_KIND_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {ACCOUNT_KIND_LABELS[option]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor={`${ids}-balance`}>
              {account ? 'Початковий залишок' : 'Залишок на рахунку'}
            </label>
            <div className="input-with-icon amount-input">
              <span className="amount-prefix">
                {currencySymbol(currency)}
              </span>
              <input
                id={`${ids}-balance`}
                type="text"
                inputMode="decimal"
                value={openingBalance}
                onChange={(event) => setOpeningBalance(event.target.value)}
                placeholder="0,00"
                autoComplete="off"
              />
            </div>
          </div>
        </div>

        <div className="field">
          <span className="field-label">Валюта рахунку</span>
          <div
            className="currency-toggle"
            role="group"
            aria-label="Валюта рахунку"
          >
            {CURRENCY_CODES.map((code) => (
              <button
                key={code}
                type="button"
                className={code === currency ? 'active' : ''}
                onClick={() => setCurrency(code)}
                disabled={currencyLocked}
                aria-pressed={code === currency}
                aria-label={`${CURRENCY_META[code].name} (${code})`}
                title={CURRENCY_META[code].name}
              >
                <strong>{CURRENCY_META[code].symbol}</strong>
                <span>{code}</span>
              </button>
            ))}
          </div>
          <p className="form-hint">
            {currencyLocked
              ? 'Валюта зафіксована, бо по рахунку вже є перекази або коригування.'
              : account
                ? 'Валюту можна змінити, поки по рахунку немає рухів.'
                : 'Основна валюта — злотий; можна вибрати євро, долар або гривню.'}
          </p>
        </div>

        <p className="form-hint">
          {account
            ? 'Зміна початкового залишку одразу змінює поточний баланс рахунку. Для точнішої історії краще використовувати коригування.'
            : 'Це стартовий залишок. Далі його змінюватимуть ручні перекази й коригування.'}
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
            {busy ? 'Зберігаємо…' : account ? 'Зберегти зміни' : 'Додати рахунок'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
