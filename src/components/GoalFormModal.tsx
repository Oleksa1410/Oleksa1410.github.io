import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, PiggyBank, StickyNote, Target } from 'lucide-react'
import {
  BASE_CURRENCY,
  CURRENCY_CODES,
  CURRENCY_META,
  currencySymbol,
  formatCurrency,
} from '../lib/currency'
import { todayISO } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { formatAmountInput, parseAmount } from '../lib/format'
import {
  savedForGoal,
  savingsBalanceAdjustment,
} from '../lib/savings'
import { useData } from '../state/DataContext'
import type { CurrencyCode, SavingsGoal } from '../lib/types'
import { CategoryIcon } from './CategoryIcon'
import { Modal } from './Modal'
import { useToast } from './Toast'

const EMOJIS = [
  '🎯', '🏖️', '✈️', '🏠', '🚗', '💻', '📱', '🎁',
  '🎓', '🛋️', '💍', '👶', '🐶', '🛡️', '🔧', '🪴',
  '🎸', '🏋️', '📷', '🚲', '🎂', '🎢', '🏡', '💰',
]

const COLORS = [
  '#FF6A1A', '#F97316', '#FFB020', '#E9C46A',
  '#2A9D8F', '#14B8A6', '#3B82F6', '#7DD3FC',
  '#9B5DE5', '#EC4899', '#F43F5E', '#8D99AE',
]

interface GoalFormModalProps {
  open: boolean
  onClose: () => void
  goal?: SavingsGoal | null
}

export function GoalFormModal({ open, onClose, goal }: GoalFormModalProps) {
  const {
    addSavingsGoal,
    updateSavingsGoal,
    addSavingsContribution,
    savingsContributions,
  } = useData()
  const { push } = useToast()
  const ids = useId()
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [initialAmount, setInitialAmount] = useState('')
  const [currency, setCurrency] = useState<CurrencyCode>(BASE_CURRENCY)
  const [targetDate, setTargetDate] = useState('')
  const [note, setNote] = useState('')
  const [icon, setIcon] = useState('🎯')
  const [color, setColor] = useState(COLORS[0])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName(goal?.name ?? '')
    setTargetAmount(goal ? formatAmountInput(goal.target_amount) : '')
    setInitialAmount(
      goal
        ? formatAmountInput(savedForGoal(savingsContributions, goal.id))
        : '',
    )
    setCurrency(goal?.currency ?? BASE_CURRENCY)
    setTargetDate(goal?.target_date ?? '')
    setNote(goal?.note ?? '')
    setIcon(goal?.icon ?? '🎯')
    setColor(goal?.color ?? COLORS[0])
    setBusy(false)
    setError(null)
  }, [goal, open])

  const currencyLocked = Boolean(
    goal && savingsContributions.some((item) => item.goal_id === goal.id),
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
      setError('Введіть назву скарбнички.')
      return
    }
    if (trimmed.length > 80) {
      setError('Назва має бути не довшою за 80 символів.')
      return
    }

    const targetText = targetAmount.trim()
    const parsedTarget = targetText === '' ? 0 : parseAmount(targetText)
    if (targetText !== '' && !Number.isFinite(parsedTarget)) {
      setError('Вкажіть суму скарбнички числом.')
      return
    }
    if (parsedTarget < 0) {
      setError('Сума скарбнички не може бути від’ємною.')
      return
    }
    if (parsedTarget > 9_999_999_999.99) {
      setError('Сума скарбнички завелика.')
      return
    }

    const balanceText = initialAmount.trim()
    if (balanceText === '' && goal) {
      setError('Вкажіть поточний залишок. Якщо на скарбничці 0 — введіть 0.')
      return
    }
    const parsedBalance =
      balanceText === '' ? 0 : parseAmount(balanceText)
    if (!Number.isFinite(parsedBalance)) {
      setError(
        goal
          ? 'Вкажіть поточний залишок числом.'
          : 'Вкажіть початкову суму числом.',
      )
      return
    }
    if (parsedBalance < 0) {
      setError(
        goal
          ? 'Поточний залишок не може бути від’ємним.'
          : 'Початкова сума не може бути від’ємною.',
      )
      return
    }
    if (parsedBalance > 9_999_999_999.99) {
      setError(
        goal ? 'Поточний залишок завеликий.' : 'Початкова сума завелика.',
      )
      return
    }

    const roundedBalance = Math.round(parsedBalance * 100) / 100
    const goalAdjustment = goal
      ? savingsBalanceAdjustment(
          savedForGoal(savingsContributions, goal.id),
          roundedBalance,
        )
      : null

    setBusy(true)
    try {
      const input = {
        name: trimmed,
        target_amount: Math.round(parsedTarget * 100) / 100,
        currency,
        target_date: targetDate || null,
        note: note.trim(),
        icon,
        color,
      }
      if (goal) {
        await updateSavingsGoal(goal.id, input)
        if (goalAdjustment) {
          try {
            await addSavingsContribution({
              goal_id: goal.id,
              type: goalAdjustment.type,
              amount: goalAdjustment.amount,
              occurred_on: todayISO(),
              note: 'Коригування залишку',
            })
          } catch (caught) {
            // Restore the goal fields if the balance movement was rejected.
            await updateSavingsGoal(goal.id, {
              name: goal.name,
              target_amount: goal.target_amount,
              currency: goal.currency,
              target_date: goal.target_date,
              note: goal.note ?? '',
              icon: goal.icon,
              color: goal.color,
            }).catch(() => undefined)
            throw caught
          }
        }
        push(
          goalAdjustment
            ? 'Скарбничку оновлено · залишок скориговано'
            : 'Скарбничку оновлено',
        )
      } else {
        await addSavingsGoal(input, roundedBalance)
        push('Скарбничку створено')
      }
      onClose()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  const previewTargetText = targetAmount.trim()
  const previewTarget =
    previewTargetText === '' ? 0 : parseAmount(previewTargetText)
  const showPreviewTarget =
    Number.isFinite(previewTarget) && previewTarget > 0

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={goal ? 'Редагувати скарбничку' : 'Нова скарбничка'}
      subtitle={
        goal
          ? currencyLocked
            ? 'Змініть назву, цільову суму, поточний залишок або дедлайн. Валюту не можна змінити, бо вже є внески.'
            : 'Змініть назву, цільову суму, поточний залишок, валюту або дедлайн. Історія внесків збережеться.'
          : 'Опишіть, на що відкладаєте кошти, скільки хочете зібрати (можна 0) та в якій валюті.'
      }
      size="md"
      closeOnBackdrop={!busy}
    >
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <div className="category-preview">
          <CategoryIcon category={{ icon, color }} size="lg" />
          <div>
            <strong>{name.trim() || 'Нова скарбничка'}</strong>
            <span>
              {showPreviewTarget
                ? `Сума · ${formatCurrency(Math.round(previewTarget * 100) / 100, currency)}`
                : previewTarget === 0
                  ? 'Без цільової суми'
                  : 'Скарбничка'}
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
            placeholder="Наприклад, Відпустка"
            maxLength={80}
            autoFocus
            required
          />
        </div>

        <div className="field">
          <span className="field-label">Валюта скарбнички</span>
          <div
            className="currency-toggle"
            role="group"
            aria-label="Валюта скарбнички"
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
          {currencyLocked && (
            <p className="form-hint">
              Валюта зафіксована, бо у скарбничці вже є внески.
            </p>
          )}
        </div>

        <div className="form-row">
          <div className="field">
            <label htmlFor={`${ids}-target`}>
              <Target size={14} aria-hidden="true" /> Сума скарбнички
            </label>
            <div className="input-with-icon amount-input">
              <span className="amount-prefix">{currencySymbol(currency)}</span>
              <input
                id={`${ids}-target`}
                type="text"
                inputMode="decimal"
                value={targetAmount}
                onChange={(event) => setTargetAmount(event.target.value)}
                placeholder="0,00"
                autoComplete="off"
              />
            </div>
          </div>
          <div className="field">
            <label htmlFor={`${ids}-date`}>
              <CalendarDays size={14} aria-hidden="true" /> Дедлайн
            </label>
            <input
              id={`${ids}-date`}
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
            />
          </div>
        </div>
        <p className="form-hint">
          Сума скарбнички може бути 0. Дедлайн необов’язковий — додайте його,
          якщо хочете бачити, до якої дати плануєте зібрати суму.
        </p>

        <div className="field">
          <label htmlFor={`${ids}-initial`}>
            <PiggyBank size={14} aria-hidden="true" />{' '}
            {goal ? 'Поточний залишок' : 'Вже накопичено'}
          </label>
          <div className="input-with-icon amount-input">
            <span className="amount-prefix">
              {currencySymbol(currency)}
            </span>
            <input
              id={`${ids}-initial`}
              type="text"
              inputMode="decimal"
              value={initialAmount}
              onChange={(event) => setInitialAmount(event.target.value)}
              placeholder="0,00"
              autoComplete="off"
            />
          </div>
          <p className="form-hint">
            {goal
              ? 'Зміна цієї суми створить коригувальний внесок або зняття на різницю. Історія рухів збережеться.'
              : 'Необов’язково. Ця сума стане початковим внеском; нові вкладення та зняття змінюватимуть залишок.'}
          </p>
        </div>

        <div className="field">
          <label htmlFor={`${ids}-note`}>
            <StickyNote size={14} aria-hidden="true" /> Коментар
          </label>
          <textarea
            id={`${ids}-note`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Необов’язково: деталі, для кого або навіщо ця скарбничка"
            rows={2}
            maxLength={500}
          />
        </div>

        <div className="field">
          <span className="field-label">Іконка</span>
          <div className="emoji-grid" role="group" aria-label="Іконка скарбнички">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className={emoji === icon ? 'active' : ''}
                onClick={() => setIcon(emoji)}
                aria-pressed={emoji === icon}
                aria-label={`Іконка ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="field-label">Колір</span>
          <div className="color-grid" role="group" aria-label="Колір скарбнички">
            {COLORS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={preset === color ? 'active' : ''}
                style={{ backgroundColor: preset }}
                onClick={() => setColor(preset)}
                aria-pressed={preset === color}
                aria-label={`Колір ${preset}`}
              />
            ))}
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
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Зберігаємо…' : goal ? 'Зберегти зміни' : 'Створити скарбничку'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
