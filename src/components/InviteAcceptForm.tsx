import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { CheckCircle2, Ticket } from 'lucide-react'
import { formatDateTime } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { useAuth } from '../state/AuthContext'
import { useToast } from './Toast'

export function InviteAcceptForm({
  initialCode = '',
}: {
  initialCode?: string
}) {
  const { getInviteInfo, redeemInvite, user } = useAuth()
  const { push } = useToast()
  const [code, setCode] = useState(initialCode)
  const [info, setInfo] = useState<Awaited<ReturnType<typeof getInviteInfo>>>(null)
  const [checking, setChecking] = useState(false)
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setCode(initialCode)
  }, [initialCode])

  useEffect(() => {
    const trimmed = code.trim()
    if (trimmed.length < 16) {
      setInfo(null)
      setChecked(false)
      setChecking(false)
      return
    }
    let cancelled = false
    const timer = window.setTimeout(() => {
      setChecking(true)
      void getInviteInfo(trimmed)
        .then((result) => {
          if (cancelled) return
          setInfo(result)
          setChecked(true)
        })
        .catch((caught) => {
          if (cancelled) return
          setInfo(null)
          setChecked(true)
          setError(errorMessage(caught))
        })
        .finally(() => {
          if (!cancelled) setChecking(false)
        })
    }, 350)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [code, getInviteInfo])

  const used = Boolean(info?.used_at)
  const expired = Boolean(
    info && new Date(info.expires_at).getTime() <= Date.now(),
  )
  const disabled = busy || checking || code.trim().length < 16 || used || expired

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (code.trim().length < 16) {
      setError('Введіть код запрошення з посилання.')
      return
    }
    setBusy(true)
    try {
      await redeemInvite(code)
      push('Запрошення прийнято. Вітаємо в сімейному бюджеті!')
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
      {user?.email && (
        <p className="form-hint">
          Ви увійшли як <strong>{user.email}</strong>.
        </p>
      )}

      <div className="field">
        <label htmlFor="invite-code">Код запрошення</label>
        <div className="input-with-icon">
          <Ticket size={17} aria-hidden="true" />
          <input
            id="invite-code"
            type="text"
            value={code}
            onChange={(event) => {
              setCode(event.target.value)
              setError(null)
            }}
            placeholder="Вставте код із посилання"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="code-input"
          />
        </div>
      </div>

      {checked && !info && !error && (
        <div className="alert alert-error" role="alert">
          Запрошення з таким кодом не знайдено.
        </div>
      )}

      {info && (
        <div className={`invite-card${used || expired ? ' invite-card-muted' : ''}`}>
          <div className="invite-card-icon" aria-hidden="true">
            {used ? <CheckCircle2 size={20} /> : <Ticket size={20} />}
          </div>
          <div>
            <strong>Запрошення для {info.invited_name}</strong>
            <span>{info.invited_email}</span>
            <small>
              {used
                ? 'Уже використане'
                : expired
                  ? 'Термін дії минув'
                  : `Дійсне до ${formatDateTime(info.expires_at)}`}
            </small>
          </div>
        </div>
      )}

      {info && !used && !expired && info.invited_email.toLowerCase() !== (user?.email ?? '').toLowerCase() && (
        <p className="form-hint">
          Запрошення виписане на {info.invited_email}, а ви входите з іншим
          email. Код усе одно можна прийняти — перевірте, чи це ваш акаунт.
        </p>
      )}

      {used && (
        <p className="form-hint">
          Це запрошення вже прийняли. Якщо це були ви — просто відкрийте
          головну сторінку.
        </p>
      )}
      {expired && (
        <p className="form-hint">
          Попросіть власника створити нове запрошення.
        </p>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <button
        type="submit"
        className="btn btn-primary btn-block btn-lg"
        disabled={disabled}
      >
        {busy
          ? 'Приймаємо…'
          : checking
            ? 'Перевіряємо код…'
            : 'Прийняти запрошення'}
      </button>
    </form>
  )
}
