import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  ArrowLeftRight,
  CreditCard,
  Landmark,
  LayoutDashboard,
  Moon,
  MoreHorizontal,
  PiggyBank,
  Plus,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  Tags,
  Users,
} from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useTheme } from '../lib/theme'
import { useAuth } from '../state/AuthContext'
import { useData } from '../state/DataContext'
import { Avatar } from './Avatar'
import { FloatingHint } from './FloatingHint'
import { Loader } from './Loader'
import { Logo } from './Logo'
import { TransactionFormModal } from './TransactionFormModal'

const mainNav = [
  { to: '/', label: 'Огляд', icon: LayoutDashboard, end: true, mobile: true },
  { to: '/transactions', label: 'Операції', icon: ArrowLeftRight, mobile: true },
  { to: '/accounts', label: 'Рахунки', icon: Landmark, mobile: true },
  { to: '/budgets', label: 'Бюджети', icon: Target, mobile: true },
  { to: '/savings', label: 'Скарбнички', icon: PiggyBank, mobile: true },
  { to: '/categories', label: 'Категорії', icon: Tags, mobile: false },
  { to: '/members', label: 'Учасники', icon: Users, mobile: false },
]

const moreNav = [
  { to: '/categories', label: 'Категорії', icon: Tags },
  { to: '/members', label: 'Учасники', icon: Users },
  { to: '/settings', label: 'Налаштування', icon: Settings },
]

export function AppShell({ children }: { children: ReactNode }) {
  const { member, user } = useAuth()
  const {
    loading,
    refreshing,
    hasLoaded,
    error,
    refresh,
    clearError,
  } = useData()
  const [theme, toggleTheme] = useTheme()
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setMobileMoreOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!mobileMoreOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMoreOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileMoreOpen])

  const moreActive = moreNav.some((item) => location.pathname === item.to)
  const displayName = member?.display_name || user?.name || 'Користувач'
  const roleLabel = member?.role === 'owner' ? 'Власник' : 'Учасник'

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand-link" aria-label="На головну">
            <Logo />
          </Link>

          <nav className="topbar-nav" aria-label="Основна навігація">
            {mainNav.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `nav-link${isActive ? ' active' : ''}`
                  }
                >
                  <Icon size={19} strokeWidth={2} />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </nav>

          <div className="topbar-actions">
            <FloatingHint
              className="sync-hint"
              content={
                <p>
                  Дані автоматично підтягуються при відкритті сторінки,
                  поверненні на вкладку й раз на 60 секунд; кнопка зі стрілками
                  поруч запускає оновлення вручну.
                </p>
              }
            >
              <span
                className="topbar-status"
                role="status"
                aria-live="polite"
              >
                <span
                  className={refreshing ? 'status-dot syncing' : 'status-dot'}
                />
                <span className="topbar-status-label">
                  {refreshing ? 'Оновлюємо…' : 'Синхронізовано'}
                </span>
              </span>
            </FloatingHint>
            <button
              type="button"
              className="icon-btn"
              onClick={() => void refresh()}
              aria-label="Оновити дані"
              title="Оновити дані"
            >
              <RefreshCw size={17} className={refreshing ? 'spin' : ''} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
              title={theme === 'dark' ? 'Світла тема' : 'Темна тема'}
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              type="button"
              className="btn btn-primary topbar-add"
              onClick={() => setQuickAddOpen(true)}
            >
              <Plus size={17} />
              <span>Додати операцію</span>
            </button>
            <Link
              to="/settings"
              className="topbar-user"
              aria-label={`Профіль і налаштування: ${displayName}`}
              title={`${displayName} · ${roleLabel} · Налаштування`}
            >
              <Avatar name={displayName} size="sm" />
            </Link>
          </div>
        </div>
      </header>

      <div className="app-main">
        <header className="mobile-topbar">
          <Link to="/" className="brand-link" aria-label="На головну">
            <Logo compact />
          </Link>
          <div className="mobile-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => void refresh()}
              aria-label="Оновити дані"
            >
              <RefreshCw size={18} className={refreshing ? 'spin' : ''} />
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-accent"
              onClick={() => setQuickAddOpen(true)}
              aria-label="Додати операцію"
            >
              <Plus size={20} />
            </button>
            <Link
              to="/settings"
              className="avatar-link"
              aria-label="Налаштування профілю"
            >
              <Avatar name={displayName} size="sm" />
            </Link>
          </div>
        </header>

        <main className="app-content">
          {error && (
            <div className="alert alert-error data-alert" role="alert">
              <span>{error}</span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  clearError()
                  void refresh()
                }}
              >
                Повторити
              </button>
            </div>
          )}

          {loading && !hasLoaded ? (
            <div className="content-loader">
              <Loader label="Завантажуємо бюджет…" />
            </div>
          ) : error && !hasLoaded ? (
            <div className="panel error-panel">
              <div className="empty-icon" aria-hidden="true">
                <CreditCard size={26} />
              </div>
              <h2>Не вдалося завантажити дані</h2>
              <p>{error}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  clearError()
                  void refresh()
                }}
              >
                Спробувати ще раз
              </button>
              <p className="form-hint">
                Якщо помилка повторюється, перевірте налаштування Neon
                (див. SETUP.md) і чи застосовано neon/schema.sql.
              </p>
            </div>
          ) : (
            children
          )}

          <footer className="app-footer">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>Сімейний бюджет · приватно для вашої родини</span>
          </footer>
        </main>
      </div>

      {mobileMoreOpen && (
        <div className="mobile-more-layer">
          <button
            type="button"
            className="mobile-more-backdrop"
            aria-label="Закрити меню"
            onClick={() => setMobileMoreOpen(false)}
          />
          <div className="mobile-more-menu" role="menu" aria-label="Інші розділи">
            {moreNav.map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `mobile-more-link${isActive ? ' active' : ''}`
                  }
                  role="menuitem"
                  onClick={() => setMobileMoreOpen(false)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              )
            })}
          </div>
        </div>
      )}

      <nav className="mobile-nav" aria-label="Мобільна навігація">
        {mainNav
          .filter((item) => item.mobile)
          .map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `mobile-nav-link${isActive ? ' active' : ''}`
                }
              >
                <Icon size={20} strokeWidth={2} />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        <button
          type="button"
          className={`mobile-nav-link mobile-more-trigger${
            moreActive || mobileMoreOpen ? ' active' : ''
          }`}
          aria-haspopup="menu"
          aria-expanded={mobileMoreOpen}
          onClick={() => setMobileMoreOpen((open) => !open)}
        >
          <MoreHorizontal size={20} strokeWidth={2} />
          <span>Ще</span>
        </button>
      </nav>

      <TransactionFormModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
    </div>
  )
}
