import { WalletCards } from 'lucide-react'

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand${compact ? ' brand-compact' : ''}`}>
      <span className="brand-mark" aria-hidden="true">
        <WalletCards size={22} strokeWidth={2.1} />
      </span>
      <span className="brand-copy">
        <strong>Сімейний бюджет</strong>
        {!compact && <span>спільні гроші під контролем</span>}
      </span>
    </div>
  )
}
