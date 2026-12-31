import { KeyRound, LogOut } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { AuthForm } from '../components/AuthForm'
import { FullScreenLoader } from '../components/Loader'
import { InviteAcceptForm } from '../components/InviteAcceptForm'
import { Logo } from '../components/Logo'
import { useAuth } from '../state/AuthContext'
import {
  IdentityErrorGate,
  OwnerSetup,
} from './AccessPages'
import { useToast } from '../components/Toast'

export function JoinPage() {
  const auth = useAuth()
  const [searchParams] = useSearchParams()
  const { push } = useToast()
  const code = searchParams.get('code')?.trim() ?? ''

  if (auth.loading) return <FullScreenLoader label="Перевіряємо запрошення…" />
  if (auth.member) return <Navigate to="/" replace />
  if (auth.identityError) return <IdentityErrorGate />

  if (auth.user) {
    if (auth.bootstrapAvailable && !code) {
      return <OwnerSetup />
    }
    return (
      <div className="gate-page">
        <div className="gate-card">
          <div className="gate-brand">
            <Logo />
          </div>
          <div className="gate-heading">
            <span className="gate-icon" aria-hidden="true">
              <KeyRound size={24} />
            </span>
            <div>
              <span className="eyebrow">Запрошення</span>
              <h1>Прийміть запрошення</h1>
              <p>
                Ви увійшли як <strong>{auth.user.email}</strong>. Перевірте
                код і приєднайтеся до сімейного бюджету.
              </p>
            </div>
          </div>
          <InviteAcceptForm initialCode={code} />
          {auth.bootstrapAvailable && (
            <div className="gate-note">
              <strong>Бюджет ще не створено.</strong> Якщо це ваш перший вхід,
              перейдіть на головну, щоб стати власником.
            </div>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm gate-signout"
            onClick={() => void auth.signOut()}
          >
            <LogOut size={15} />
            Вийти з акаунта
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="auth-page">
      <aside className="auth-hero auth-hero-join">
        <div className="auth-hero-top">
          <Logo />
          <span className="pill pill-light">Запрошення</span>
        </div>
        <div className="auth-hero-copy">
          <span className="eyebrow eyebrow-light">Спільний бюджет</span>
          <h1>
            Вас запрошено
            <br />
            <span className="headline-accent">до сімейного бюджету</span>
            <span className="headline-dot">.</span>
          </h1>
          <p>
            Створіть акаунт і приєднайтеся до спільного обліку. Усі доходи,
            витрати й ліміти будуть видні вам і власнику бюджету.
          </p>
        </div>
        <div className="auth-hero-note">
          <KeyRound size={19} />
          <p>
            Код запрошення — одноразовий. Він діє 7 днів, поки власник не
            скасує його або ви не приймете запрошення.
          </p>
        </div>
      </aside>

      <section className="auth-panel">
        <div className="auth-card">
          <div className="auth-card-head">
            <span className="eyebrow">Приєднання</span>
            <h2>Створіть акаунт</h2>
            <p>
              Якщо у вас уже є акаунт, перемкніться на «Увійти». Після цього
              прийміть запрошення за кодом.
            </p>
          </div>

          <AuthForm
            initialMode={code ? 'signup' : 'signin'}
            onSuccess={() => {
              if (code) {
                return auth
                  .redeemInvite(code)
                  .then(() => push('Запрошення прийнято. Вітаємо!'))
              }
              return undefined
            }}
          />

          <p className="auth-footnote muted">
            {code
              ? 'Код із посилання вже підставиться на наступному кроці.'
              : 'Якщо ви маєте посилання-запрошення, відкрийте його повністю — код підставиться автоматично.'}
          </p>
          <Link to="/login" className="auth-back-link">
            ← Уже маєте акаунт? Увійдіть
          </Link>
        </div>
      </section>
    </div>
  )
}
