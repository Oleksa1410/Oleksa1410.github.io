import { useState } from 'react'
import type { ReactNode } from 'react'
import {
  Archive,
  ArrowLeftRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sun,
  Target,
  Tags,
  Users,
} from 'lucide-react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useTheme } from '../lib/theme'
import { useAuth } from '../state/AuthContext'
import { useData } from '../state/DataContext'
import { Avatar } from './Avatar'
import { Loader } from './Loader'
import { Logo } from './Logo'
import { TransactionFormModal } from './TransactionFormModal'

const mainNav = [
  { to: '/', label: 'Огляд', icon: LayoutDashboard, end: true, mobile: true },
  { to: '/transactions', label: 'Операції', icon: ArrowLeftRight, mobile: true },
  { to: '/budgets', label: 'Бюджети', icon: Target, mobile: true },
  { to: '/categories', label: 'Категорії', icon: Tags, mobile: true },
  { to: '/members', label: 'Учасники', icon: Users, mobile: true },
  { to: '/settings', label: 'Налаштування', icon: Settings, mobile: false },
]

export function AppShell({ children }: { children: ReactNode }) {
  const { member, user, signOut } = useAuth()
  const {
    loading,
    refreshing,
    hasLoaded,
    error,
    refresh,
    clearError,
  } = useData()
  const navigate = useNavigate()
  const [theme, toggleTheme] = useTheme()
  const [quickAddOpen, setQuickAddOpen] = useState(false)

  const displayName = member?.display_name || user?.name || 'Користувач'
  const roleLabel = member?.role === 'owner' ? 'Власник' : 'Учасник'

  const handleSignOut = async () => {
    await signOut()
    navigate('/login', { replace: true })
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-top">
          <Link to="/" className="brand-link" aria-label="На головну">
            <Logo />
          </Link>
          <button
            type="button"
            className="btn btn-primary btn-block sidebar-add"
            onClick={() => setQuickAddOpen(true)}
          >
            <Plus size={18} />
            Додати операцію
          </button>
          <nav className="sidebar-nav" aria-label="Основна навігація">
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
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-status">
            <span className={refreshing ? 'status-dot syncing' : 'status-dot'} />
            <span>
              {refreshing
                ? 'Оновлюємо дані…'
                : 'Дані синхронізуються з Neon'}
            </span>
          </div>
          <div className="sidebar-user">
            <Link to="/settings" className="sidebar-user-link">
              <Avatar name={displayName} size="md" />
              <span className="sidebar-user-copy">
                <strong>{displayName}</strong>
                <small>{roleLabel}</small>
              </span>
            </Link>
            <div className="sidebar-user-actions">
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
                className="icon-btn"
                onClick={() => void handleSignOut()}
                aria-label="Вийти з акаунта"
                title="Вийти"
              >
                <LogOut size={17} />
              </button>
            </div>
          </div>
        </div>
      </aside>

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
            <Archive size={14} aria-hidden="true" />
            <span>Сімейний бюджет · зберігається у вашому Neon</span>
          </footer>
        </main>
      </div>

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
      </nav>

      <TransactionFormModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />
    </div>
  )
}
