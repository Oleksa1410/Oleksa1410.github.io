import type { ReactNode } from 'react'

export function PageHeader({
  eyebrow,
  title,
  titleSuffix,
  subtitle,
  actions,
}: {
  eyebrow?: string
  title: string
  titleSuffix?: ReactNode
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>
          {title}{' '}
          {titleSuffix && (
            <span className="page-title-suffix">{titleSuffix}</span>
          )}
        </h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  )
}
