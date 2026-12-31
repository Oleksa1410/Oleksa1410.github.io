export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand${compact ? ' brand-compact' : ''}`}>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 40 40" fill="none">
          <path
            d="M9 27.5 16.5 21 21 24.5 30 14"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="30" cy="14" r="3.6" fill="#ff6a1a" />
          <path
            d="M9 32.5h22"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity=".32"
          />
        </svg>
      </span>
      <span className="brand-copy">
        <strong>Сімейний</strong>
        <span>Бюджет</span>
      </span>
    </div>
  )
}
