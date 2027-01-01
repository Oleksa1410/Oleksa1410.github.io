import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { FullScreenLoader } from './components/Loader'
import { RippleLayer } from './components/RippleLayer'
import { ToastProvider } from './components/Toast'
import { isNeonConfigured } from './lib/neon'
import {
  IdentityErrorGate,
  InviteGate,
  OwnerSetup,
  SetupRequiredPage,
} from './pages/AccessPages'
import { AccountsPage } from './pages/AccountsPage'
import { BudgetsPage } from './pages/BudgetsPage'
import { CategoriesPage } from './pages/CategoriesPage'
import { DashboardPage } from './pages/DashboardPage'
import { JoinPage } from './pages/JoinPage'
import { LoginPage } from './pages/LoginPage'
import { MembersPage } from './pages/MembersPage'
import { SavingsPage } from './pages/SavingsPage'
import { SettingsPage } from './pages/SettingsPage'
import { TransactionsPage } from './pages/TransactionsPage'
import { AuthProvider, useAuth } from './state/AuthContext'
import { CurrencyRatesProvider } from './state/CurrencyRatesContext'
import { DataProvider } from './state/DataContext'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/join" element={<JoinPage />} />
      <Route path="/*" element={<ProtectedApp />} />
    </Routes>
  )
}

function ProtectedApp() {
  const auth = useAuth()

  if (auth.loading) return <FullScreenLoader label="Перевіряємо доступ…" />
  if (!auth.user) return <Navigate to="/login" replace />
  if (auth.identityError) return <IdentityErrorGate />

  if (!auth.member) {
    return auth.bootstrapAvailable ? <OwnerSetup /> : <InviteGate />
  }

  return (
    <DataProvider>
      <CurrencyRatesProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/transactions" element={<TransactionsPage />} />
            <Route path="/accounts" element={<AccountsPage />} />
            <Route path="/budgets" element={<BudgetsPage />} />
            <Route path="/savings" element={<SavingsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/members" element={<MembersPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </CurrencyRatesProvider>
    </DataProvider>
  )
}

export default function App() {
  if (!isNeonConfigured) {
    return <SetupRequiredPage />
  }

  return (
    <HashRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
          <RippleLayer />
        </ToastProvider>
      </AuthProvider>
    </HashRouter>
  )
}
