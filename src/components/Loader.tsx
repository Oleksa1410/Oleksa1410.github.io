import { LoaderCircle } from 'lucide-react'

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
      <div className="loader-card">
        <span className="brand-mark" aria-hidden="true">
          <LoaderCircle className="spin" size={22} />
        </span>
        <Loader label={label ?? 'Готуємо ваш бюджет…'} />
      </div>
    </div>
  )
}
