import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Check,
  LockKeyhole,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { PageHeader } from '../components/PageHeader'
import { useToast } from '../components/Toast'
import { errorMessage } from '../lib/errors'
import { requireNeon } from '../lib/neon'
import { ensureResultOk } from '../lib/result'
import { useAuth } from '../state/AuthContext'

export function SettingsPage() {
  const { user, member, updateDisplayName, signOut } = useAuth()
  const { push } = useToast()
  const navigate = useNavigate()
  const [name, setName] = useState(member?.display_name ?? '')
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [revokeOthers, setRevokeOthers] = useState(true)
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  useEffect(() => {
    setName(member?.display_name ?? '')
  }, [member?.display_name])

  const email = user?.email ?? member?.email ?? ''
  const roleLabel = member?.role === 'owner' ? 'Власник бюджету' : 'Учасник'

  const handleProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setProfileError(null)
    if (!name.trim()) {
      setProfileError('Введіть ім’я.')
      return
    }
    setProfileBusy(true)
    try {
      await updateDisplayName(name)
      push('Ім’я оновлено')
    } catch (caught) {
      setProfileError(errorMessage(caught))
    } finally {
      setProfileBusy(false)
    }
  }

  const handlePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPasswordError(null)
    if (!currentPassword || !newPassword) {
      setPasswordError('Заповніть поточний і новий пароль.')
      return
    }
    if (newPassword.length < 8) {
      setPasswordError('Новий пароль має містити щонайменше 8 символів.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Нові паролі не збігаються.')
      return
    }

    setPasswordBusy(true)
    try {
      const result = await requireNeon().auth.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions: revokeOthers,
      })
      ensureResultOk(result)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      push('Пароль оновлено')
    } catch (caught) {
      setPasswordError(errorMessage(caught))
    } finally {
      setPasswordBusy(false)
    }
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <>
      <PageHeader
        eyebrow="Акаунт"
        title="Налаштування"
        subtitle="Ваш профіль, пароль і вихід із бюджету. Дані сім’ї залишаються спільними."
      />

      <div className="settings-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Профіль</h2>
              <p>Ім’я показується поруч із вашими операціями.</p>
            </div>
          </div>
          <div className="profile-card">
            <Avatar name={name || email} size="lg" />
            <div>
              <strong>{name || 'Без імені'}</strong>
              <span>{email}</span>
              <span className="badge badge-owner">{roleLabel}</span>
            </div>
          </div>
          <form className="form-grid" onSubmit={(event) => void handleProfile(event)}>
            <div className="field">
              <label htmlFor="profile-name">Ім’я</label>
              <div className="input-with-icon">
                <UserRound size={17} aria-hidden="true" />
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                  required
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="profile-email">Email</label>
              <div className="input-with-icon input-disabled">
                <Mail size={17} aria-hidden="true" />
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  disabled
                />
              </div>
              <p className="form-hint">
                Email змінюється лише у Neon Auth / через повторну реєстрацію.
              </p>
            </div>
            {profileError && (
              <div className="alert alert-error" role="alert">
                {profileError}
              </div>
            )}
            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={profileBusy}
              >
                {profileBusy ? 'Зберігаємо…' : 'Зберегти ім’я'}
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Пароль</h2>
              <p>Змініть пароль, якщо є підозра, що його хтось знає.</p>
            </div>
          </div>
          <form className="form-grid" onSubmit={(event) => void handlePassword(event)}>
            <div className="field">
              <label htmlFor="current-password">Поточний пароль</label>
              <div className="input-with-icon">
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="new-password">Новий пароль</label>
              <div className="input-with-icon">
                <LockKeyhole size={17} aria-hidden="true" />
                <input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  required
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="confirm-password">Повторіть новий пароль</label>
              <div className="input-with-icon">
                <Check size={17} aria-hidden="true" />
                <input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={revokeOthers}
                onChange={(event) => setRevokeOthers(event.target.checked)}
              />
              <span>
                Вийти з усіх інших пристроїв після зміни пароля
              </span>
            </label>
            {passwordError && (
              <div className="alert alert-error" role="alert">
                {passwordError}
              </div>
            )}
            <div className="form-actions">
              <button
                type="submit"
                className="btn btn-primary"
                disabled={passwordBusy}
              >
                {passwordBusy ? 'Оновлюємо…' : 'Оновити пароль'}
              </button>
            </div>
          </form>
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Сесія</h2>
              <p>Вийти з акаунта на цьому пристрої.</p>
            </div>
            <span className="panel-icon" aria-hidden="true">
              <ShieldCheck size={20} />
            </span>
          </div>
          <div className="session-box">
            <div>
              <span>Поточний вхід</span>
              <strong>{email}</strong>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void handleSignOut()}
            >
              <LogOut size={16} />
              Вийти
            </button>
          </div>
          <p className="form-hint">
            Вихід стосується лише цього браузера. Спільні дані залишаться в
            Neon і будуть доступні після наступного входу.
          </p>
        </section>
      </div>
    </>
  )
}
