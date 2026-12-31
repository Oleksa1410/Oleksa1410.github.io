import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react'
import { errorMessage } from '../lib/errors'
import { useAuth } from '../state/AuthContext'

type Mode = 'signin' | 'signup'

export function AuthForm({
  initialMode = 'signin',
  onSuccess,
}: {
  initialMode?: Mode
  onSuccess?: () => void | Promise<void>
}) {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<Mode>(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ids = useId()

  const switchMode = (next: Mode) => {
    setMode(next)
    setError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (!email.trim() || !password) {
      setError('Заповніть email і пароль.')
      return
    }
    if (mode === 'signup' && !name.trim()) {
      setError('Вкажіть, як до вас звертатися.')
      return
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Пароль має містити щонайменше 8 символів.')
      return
    }
    setBusy(true)
    try {
      if (mode === 'signup') {
        await signUp(name, email, password)
      } else {
        await signIn(email, password)
      }
      setPassword('')
      if (onSuccess) await onSuccess()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-form-wrap">
      <div className="auth-tabs" role="tablist" aria-label="Вхід або реєстрація">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signin'}
          className={mode === 'signin' ? 'active' : ''}
          onClick={() => switchMode('signin')}
        >
          Увійти
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signup'}
          className={mode === 'signup' ? 'active' : ''}
          onClick={() => switchMode('signup')}
        >
          Створити акаунт
        </button>
      </div>

      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        {mode === 'signup' && (
          <div className="field">
            <label htmlFor={`${ids}-name`}>Ім’я</label>
            <div className="input-with-icon">
              <UserRound size={17} aria-hidden="true" />
              <input
                id={`${ids}-name`}
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Наприклад, Олена"
                autoComplete="name"
                maxLength={80}
                required
              />
            </div>
          </div>
        )}

        <div className="field">
          <label htmlFor={`${ids}-email`}>Email</label>
          <div className="input-with-icon">
            <Mail size={17} aria-hidden="true" />
            <input
              id={`${ids}-email`}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor={`${ids}-password`}>Пароль</label>
          <div className="input-with-icon">
            <LockKeyhole size={17} aria-hidden="true" />
            <input
              id={`${ids}-password`}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={mode === 'signup' ? 'Мінімум 8 символів' : 'Ваш пароль'}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              minLength={mode === 'signup' ? 8 : undefined}
              maxLength={128}
              required
            />
            <button
              type="button"
              className="input-action"
              onClick={() => setShowPassword((current) => !current)}
              aria-label={showPassword ? 'Сховати пароль' : 'Показати пароль'}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        {mode === 'signup' && (
          <p className="form-hint">
            Акаунт дає змогу увійти, але доступ до сімейного бюджету
            з’явиться лише після прийняття запрошення від власника.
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
          disabled={busy}
        >
          {busy
            ? 'Хвилинку…'
            : mode === 'signup'
              ? 'Створити акаунт'
              : 'Увійти'}
        </button>
      </form>
    </div>
  )
}
