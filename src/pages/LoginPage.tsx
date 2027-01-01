import {
  ArrowRight,
  PiggyBank,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { AuthForm } from '../components/AuthForm'
import { FullScreenLoader } from '../components/Loader'
import { Logo } from '../components/Logo'
import { formatMoney } from '../lib/format'
import { useAuth } from '../state/AuthContext'

export function LoginPage() {
  const auth = useAuth()
  const navigate = useNavigate()

  if (auth.loading) return <FullScreenLoader label="Перевіряємо сесію…" />
  if (auth.user) return <Navigate to="/" replace />

  return (
    <div className="auth-page">
      <aside className="auth-hero">
        <div className="auth-hero-top">
          <Logo />
          <span className="pill pill-light">Сімейний облік</span>
        </div>

        <div className="auth-hero-copy">
          <span className="eyebrow eyebrow-light">Один бюджет на двох</span>
          <h1>
            Гроші сім’ї —
            <br />
            <span className="headline-accent">на одній сторінці</span>
            <span className="headline-dot">.</span>
          </h1>
          <p>
            Записуйте доходи й витрати, ставте місячні ліміти та дивіться, куди
            насправді йдуть кошти. Без таблиць і без здогадок.
          </p>
        </div>

        <div className="auth-preview" aria-hidden="true">
          <div className="auth-preview-card">
            <span>Цього місяця</span>
            <strong>{formatMoney(48_250)}</strong>
            <div className="auth-preview-bars">
              <i style={{ height: '44%' }} />
              <i style={{ height: '72%' }} />
              <i style={{ height: '58%' }} />
              <i style={{ height: '86%' }} />
              <i style={{ height: '66%' }} />
              <i style={{ height: '92%' }} />
            </div>
          </div>
          <div className="auth-preview-chip">
            <PiggyBank size={17} />
            <span>
              <small>Відкладено</small>
              <strong>{formatMoney(12_400)}</strong>
            </span>
          </div>
        </div>

        <ul className="auth-features">
          <li>
            <Users size={18} />
            <span>Спільні операції для всієї родини</span>
          </li>
          <li>
            <Target size={18} />
            <span>Місячні ліміти за категоріями</span>
          </li>
          <li>
            <ShieldCheck size={18} />
            <span>Вхід за запрошенням і захист даних</span>
          </li>
        </ul>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-card-head">
            <span className="eyebrow">Вхід</span>
            <h2>Повертайтеся до бюджету</h2>
            <p>
              Введіть email і пароль. Якщо ви тут уперше — створіть акаунт і
              приєднайтеся за запрошенням власника.
            </p>
          </div>

          {auth.identityError && (
            <div className="alert alert-error" role="alert">
              <span>{auth.identityError}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void auth.refresh()}
              >
                Повторити
              </button>
            </div>
          )}

          <AuthForm onSuccess={() => navigate('/')} />

          <div className="auth-divider">
            <span>або</span>
          </div>

          <Link to="/join" className="invite-link-card">
            <span className="invite-link-icon">
              <Users size={19} />
            </span>
            <span>
              <strong>Маєте запрошення?</strong>
              <small>Приєднайтеся за посиланням від власника бюджету</small>
            </span>
            <ArrowRight size={18} />
          </Link>

          <p className="auth-footnote muted">
            Реєстрація сама по собі не відкриває доступ до даних. Потрібне
            запрошення, крім першого налаштування власника.
          </p>
        </div>
      </section>
    </div>
  )
}
