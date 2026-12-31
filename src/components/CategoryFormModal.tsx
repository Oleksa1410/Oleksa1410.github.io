import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { errorMessage } from '../lib/errors'
import { useData } from '../state/DataContext'
import type { Category, TxKind } from '../lib/types'
import { CategoryIcon } from './CategoryIcon'
import { Modal } from './Modal'
import { useToast } from './Toast'

const EMOJIS = [
  '🛒', '🏠', '💡', '🚗', '💊', '🎬', '👕', '🎓',
  '🎁', '✈️', '🧸', '📦', '💼', '🏆', '💻', '📈',
  '💰', '🍔', '☕', '🏋️', '🐾', '🎮', '📱', '🔧',
  '🌿', '🧾', '🚌', '⛽', '🏥', '🎨', '🎵', '🎂',
]

const COLORS = [
  '#E76F51', '#F4A261', '#E9C46A', '#2A9D8F',
  '#457B9D', '#3A86FF', '#9B5DE5', '#FF006E',
  '#00B4D8', '#8D99AE', '#6A994E', '#BC6C25',
]

interface CategoryFormModalProps {
  open: boolean
  onClose: () => void
  category?: Category | null
  initialKind?: TxKind
}

export function CategoryFormModal({
  open,
  onClose,
  category,
  initialKind = 'expense',
}: CategoryFormModalProps) {
  const { addCategory, updateCategory } = useData()
  const { push } = useToast()
  const [kind, setKind] = useState<TxKind>('expense')
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('📦')
  const [color, setColor] = useState(COLORS[0])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setKind(category?.kind ?? initialKind)
    setName(category?.name ?? '')
    setIcon(category?.icon ?? '📦')
    setColor(category?.color ?? COLORS[0])
    setError(null)
    setBusy(false)
  }, [open, category, initialKind])

  const handleClose = () => {
    if (busy) return
    onClose()
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Введіть назву категорії.')
      return
    }
    if (trimmed.length > 60) {
      setError('Назва має бути не довшою за 60 символів.')
      return
    }

    setBusy(true)
    try {
      const input = { name: trimmed, kind, icon, color }
      if (category) {
        await updateCategory(category.id, input)
        push('Категорію оновлено')
      } else {
        await addCategory(input)
        push('Категорію додано')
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
      title={category ? 'Редагувати категорію' : 'Нова категорія'}
      subtitle={
        category
          ? 'Тип категорії не змінюємо, щоб не зламати історію операцій.'
          : 'Категорії допомагають бачити, куди насправді йдуть гроші.'
      }
      size="sm"
      closeOnBackdrop={!busy}
    >
      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        {!category && (
          <div className="type-toggle" role="group" aria-label="Тип категорії">
            <button
              type="button"
              className={kind === 'expense' ? 'active type-expense' : 'type-expense'}
              onClick={() => setKind('expense')}
              aria-pressed={kind === 'expense'}
            >
              <ArrowDownLeft size={17} />
              Витрата
            </button>
            <button
              type="button"
              className={kind === 'income' ? 'active type-income' : 'type-income'}
              onClick={() => setKind('income')}
              aria-pressed={kind === 'income'}
            >
              <ArrowUpRight size={17} />
              Дохід
            </button>
          </div>
        )}

        <div className="category-preview">
          <CategoryIcon category={{ icon, color }} size="lg" />
          <div>
            <strong>{name.trim() || 'Назва категорії'}</strong>
            <span>{kind === 'income' ? 'Дохід' : 'Витрата'}</span>
          </div>
        </div>

        <div className="field">
          <label htmlFor="category-name">Назва</label>
          <input
            id="category-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Наприклад, Продукти"
            maxLength={60}
            autoFocus
            required
          />
        </div>

        <div className="field">
          <span className="field-label">Іконка</span>
          <div className="emoji-grid" role="group" aria-label="Іконка категорії">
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
          <div className="color-grid" role="group" aria-label="Колір категорії">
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
            {busy ? 'Зберігаємо…' : category ? 'Зберегти' : 'Додати категорію'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
