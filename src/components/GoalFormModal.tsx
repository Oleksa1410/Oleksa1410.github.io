import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { CalendarDays, StickyNote, Target } from 'lucide-react'
import { errorMessage } from '../lib/errors'
import { formatAmountInput, formatMoney, parseAmount } from '../lib/format'
import { useData } from '../state/DataContext'
import type { SavingsGoal } from '../lib/types'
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
  const { addSavingsGoal, updateSavingsGoal } = useData()
  const { push } = useToast()
  const ids = useId()
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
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
    setTargetDate(goal?.target_date ?? '')
    setNote(goal?.note ?? '')
    setIcon(goal?.icon ?? '🎯')
    setColor(goal?.color ?? COLORS[0])
    setBusy(false)
    setError(null)
  }, [goal, open])

  const handleClose = () => {
    if (busy) return
    onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    const trimmed = name.trim()
    if (!trimmed) {
      setError('Введіть назву цілі.')
      return
    }
    if (trimmed.length > 80) {
      setError('Назва має бути не довшою за 80 символів.')
      return
    }

    const parsedTarget = parseAmount(targetAmount)
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      setError('Вкажіть суму цілі більшу за нуль.')
      return
    }
    if (parsedTarget > 9_999_999_999.99) {
      setError('Сума цілі завелика.')
      return
    }

    setBusy(true)
    try {
      const input = {
        name: trimmed,
        target_amount: Math.round(parsedTarget * 100) / 100,
        target_date: targetDate || null,
        note: note.trim(),
        icon,
        color,
      }
      if (goal) {
        await updateSavingsGoal(goal.id, input)
        push('Ціль оновлено')
      } else {
        await addSavingsGoal(input)
        push('Ціль створено')
      }
      onClose()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  const previewTarget = parseAmount(targetAmount)
  const showPreviewTarget =
    Number.isFinite(previewTarget) && previewTarget > 0

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={goal ? 'Редагувати ціль' : 'Нова ціль'}
      subtitle={
        goal
          ? 'Змініть назву, суму або дедлайн. Історія внесків збережеться.'
          : 'Опишіть, на що відкладаєте кошти, і скільки хочете зібрати.'
      }
      size="md"
      closeOnBackdrop={!busy}
    >
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <div className="category-preview">
          <CategoryIcon category={{ icon, color }} size="lg" />
          <div>
            <strong>{name.trim() || 'Нова ціль'}</strong>
            <span>
              {showPreviewTarget
                ? `Ціль · ${formatMoney(Math.round(previewTarget * 100) / 100)}`
                : 'Ціль накопичення'}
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

        <div className="form-row">
          <div className="field">
            <label htmlFor={`${ids}-target`}>
              <Target size={14} aria-hidden="true" /> Сума цілі
            </label>
            <div className="input-with-icon amount-input">
              <span className="amount-prefix">₴</span>
              <input
                id={`${ids}-target`}
                type="text"
                inputMode="decimal"
                value={targetAmount}
                onChange={(event) => setTargetAmount(event.target.value)}
                placeholder="0,00"
                autoComplete="off"
                required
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
          Дедлайн необов’язковий. Додайте його, якщо хочете бачити, до якої
          дати плануєте зібрати суму.
        </p>

        <div className="field">
          <label htmlFor={`${ids}-note`}>
            <StickyNote size={14} aria-hidden="true" /> Коментар
          </label>
          <textarea
            id={`${ids}-note`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Необов’язково: деталі, для кого або навіщо ця ціль"
            rows={2}
            maxLength={500}
          />
        </div>

        <div className="field">
          <span className="field-label">Іконка</span>
          <div className="emoji-grid" role="group" aria-label="Іконка цілі">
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
          <div className="color-grid" role="group" aria-label="Колір цілі">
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
            {busy ? 'Зберігаємо…' : goal ? 'Зберегти зміни' : 'Створити ціль'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
