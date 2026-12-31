import { LoaderCircle } from 'lucide-react'
import { Logo } from './Logo'

export function Loader({ label = 'Завантаження…' }: { label?: string }) {
  return (
    <div className="loader" role="status" aria-live="polite">
      <LoaderCircle className="spin" size={22} />
      <span>{label}</span>
    </div>
  )
}

export function FullScreenLoader({ label }: { label?: string }) {
  return (
    <div className="loader-full">
      <div className="loader-shell">
        <Logo />
        <div className="loader-card">
          <Loader label={label ?? 'Готуємо ваш бюджет…'} />
        </div>
      </div>
    </div>
  )
}
