import { useId } from 'react'

export function Logo({ compact = false }: { compact?: boolean }) {
  const gradientId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const walletGradient = `logo-wallet-${gradientId}`
  const claspGradient = `logo-clasp-${gradientId}`

  return (
    <div className={`brand${compact ? ' brand-compact' : ''}`}>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none">
          <defs>
            <linearGradient
              id={walletGradient}
              x1="16"
              y1="22"
              x2="47"
              y2="50"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#FFF9EA" />
              <stop offset="1" stopColor="#EADABC" />
            </linearGradient>
            <linearGradient
              id={claspGradient}
              x1="39"
              y1="28"
              x2="58"
              y2="42"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#FF7A1A" />
              <stop offset="1" stopColor="#FFB020" />
            </linearGradient>
          </defs>
          <rect
            x="11.5"
            y="20.5"
            width="41"
            height="28"
            rx="8.5"
            fill={`url(#${walletGradient})`}
          />
          <path
            d="M17.5 21.5h19"
            stroke="#FFFFFF"
            strokeOpacity=".5"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <rect
            x="36.5"
            y="27.5"
            width="21"
            height="14"
            rx="7"
            fill={`url(#${claspGradient})`}
          />
          <circle cx="45.2" cy="34.5" r="2.8" fill="#F4EBD7" />
        </svg>
      </span>
      <span className="brand-copy">
        <strong>Сімейний</strong>
        <span>Бюджет</span>
      </span>
    </div>
  )
}
