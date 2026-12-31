import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { errorMessage } from '../lib/errors'
import { Modal } from './Modal'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  tone?: 'danger' | 'primary'
  onConfirm: () => Promise<void> | void
  onClose: () => void
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Підтвердити',
  tone = 'danger',
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleClose = () => {
    if (busy) return
    setError(null)
    onClose()
  }

  const handleConfirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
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
      title={title}
      onClose={handleClose}
      size="sm"
      closeOnBackdrop={!busy}
    >
      <div className="confirm-content">
        <div className={`confirm-icon confirm-icon-${tone}`} aria-hidden="true">
          <AlertTriangle size={22} />
        </div>
        <p>{message}</p>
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
          type="button"
          className={`btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}`}
          onClick={() => void handleConfirm()}
          disabled={busy}
        >
          {busy ? 'Виконуємо…' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
