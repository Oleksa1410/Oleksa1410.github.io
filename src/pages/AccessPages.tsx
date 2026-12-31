import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  AlertTriangle,
  Database,
  ExternalLink,
  KeyRound,
  LogOut,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'
import { errorMessage } from '../lib/errors'
import { useAuth } from '../state/AuthContext'
import { InviteAcceptForm } from '../components/InviteAcceptForm'
import { Logo } from '../components/Logo'
import { useToast } from '../components/Toast'

function GateFrame({
  children,
  wide = false,
}: {
  children: ReactNode
  wide?: boolean
}) {
  return (
    <div className="gate-page">
      <div className={`gate-card${wide ? ' gate-card-wide' : ''}`}>
        <div className="gate-brand">
          <Logo />
        </div>
        {children}
      </div>
    </div>
  )
}

export function SetupRequiredPage() {
  return (
    <GateFrame wide>
      <div className="gate-heading">
        <span className="gate-icon" aria-hidden="true">
          <Database size={24} />
        </span>
        <div>
          <span className="eyebrow">Перший запуск</span>
          <h1>Підключіть Neon</h1>
          <p>
            Застосунок уже зібрано, але йому бракує двох адрес Neon: Auth URL і
            Data API URL. Це публічні адреси, не пароль від бази.
          </p>
        </div>
      </div>

      <ol className="setup-steps">
        <li>
          <span className="step-number">1</span>
          <div>
            <strong>Створіть безкоштовний проєкт Neon</strong>
            <p>
              У Neon Console відкрийте{' '}
              <a
                href="https://console.neon.tech"
                target="_blank"
                rel="noreferrer"
              >
                console.neon.tech <ExternalLink size={13} />
              </a>
              . Регіон — AWS, без IP Allow і Private Networking.
            </p>
          </div>
        </li>
        <li>
          <span className="step-number">2</span>
          <div>
            <strong>Увімкніть Better Auth і Data API</strong>
            <p>
              У налаштуваннях проєкту ввімкніть email/password вхід і Data API
              з авторизацією через Better Auth. Додайте адресу сайту до
              Trusted domains.
            </p>
          </div>
        </li>
        <li>
          <span className="step-number">3</span>
          <div>
            <strong>Виконайте SQL зі сховища</strong>
            <p>
              Вставте вміст <code>neon/schema.sql</code> у Neon SQL Editor і
              оновіть кеш схеми Data API.
            </p>
          </div>
        </li>
        <li>
          <span className="step-number">4</span>
          <div>
            <strong>Додайте адреси у збірку</strong>
            <p>
              Для локальної роботи — у <code>.env.local</code>, для GitHub
              Pages — у змінні збірки.
            </p>
            <pre className="code-block">
              <code>{`VITE_NEON_AUTH_URL=https://…neonauth…/…/auth
VITE_NEON_DATA_API_URL=https://…apirest…/…/rest/v1`}</code>
            </pre>
          </div>
        </li>
      </ol>

      <div className="gate-note">
        <ShieldCheck size={18} aria-hidden="true" />
        <p>
          Після змін перезапустіть <code>npm run dev</code> або перебудуйте
          сайт. Покрокова інструкція українською — у <code>SETUP.md</code>.
        </p>
      </div>
    </GateFrame>
  )
}

export function IdentityErrorGate() {
  const { identityError, refresh, signOut } = useAuth()
  const [busy, setBusy] = useState(false)

  const handleRetry = async () => {
    setBusy(true)
    try {
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <GateFrame>
      <div className="gate-heading">
        <span className="gate-icon gate-icon-danger" aria-hidden="true">
          <AlertTriangle size={24} />
        </span>
        <div>
          <span className="eyebrow">Потрібна перевірка</span>
          <h1>Доступ поки не підтверджено</h1>
          <p>{identityError ?? 'Не вдалося перевірити ваш доступ.'}</p>
        </div>
      </div>
      <div className="gate-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void handleRetry()}
          disabled={busy}
        >
          {busy ? 'Перевіряємо…' : 'Спробувати ще раз'}
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void signOut()}
        >
          <LogOut size={16} />
          Вийти
        </button>
      </div>
    </GateFrame>
  )
}

export function OwnerSetup() {
  const { user, bootstrapOwner, signOut } = useAuth()
  const { push } = useToast()
  const [name, setName] = useState(
    user?.name || user?.email?.split('@')[0] || 'Власник',
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError('Введіть ім’я.')
      return
    }
    setBusy(true)
    try {
      await bootstrapOwner(name)
      push('Сімейний бюджет створено. Ласкаво просимо!')
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <GateFrame>
      <div className="gate-heading">
        <span className="gate-icon" aria-hidden="true">
          <Sparkles size={24} />
        </span>
        <div>
          <span className="eyebrow">Перше налаштування</span>
          <h1>Створіть сімейний бюджет</h1>
          <p>
            Це можна зробити лише один раз. Ви станете власником і зможете
            запрошувати інших учасників.
          </p>
        </div>
      </div>

      <div className="gate-account">
        <span>Акаунт</span>
        <strong>{user?.email}</strong>
      </div>

      <form className="form-grid" onSubmit={(event) => void handleSubmit(event)}>
        <div className="field">
          <label htmlFor="owner-name">Як до вас звертатися?</label>
          <input
            id="owner-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            autoFocus
            required
          />
        </div>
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
          {busy ? 'Створюємо…' : 'Створити сімейний бюджет'}
        </button>
      </form>

      <div className="gate-note">
        <Users size={18} aria-hidden="true" />
        <p>
          Дружину чи інших рідних додавайте вже всередині: розділ
          «Учасники» → «Запросити користувача».
        </p>
      </div>

      <button
        type="button"
        className="btn btn-ghost btn-sm gate-signout"
        onClick={() => void signOut()}
      >
        <LogOut size={15} />
        Вийти з іншого акаунта
      </button>
    </GateFrame>
  )
}

export function InviteGate() {
  const { user, signOut } = useAuth()
  return (
    <GateFrame>
      <div className="gate-heading">
        <span className="gate-icon" aria-hidden="true">
          <KeyRound size={24} />
        </span>
        <div>
          <span className="eyebrow">Доступ за запрошенням</span>
          <h1>Приєднайтеся до бюджету</h1>
          <p>
            Ви вже створили акаунт <strong>{user?.email}</strong>, але ще не є
            учасником сімейного бюджету. Вставте код із запрошення, яке
            надіслав власник.
          </p>
        </div>
      </div>

      <InviteAcceptForm />

      <button
        type="button"
        className="btn btn-ghost btn-sm gate-signout"
        onClick={() => void signOut()}
      >
        <LogOut size={15} />
        Вийти з іншого акаунта
      </button>
    </GateFrame>
  )
}
