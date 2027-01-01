import type { ReactNode } from 'react'

export function PageHeader({
  title,
  titleSuffix,
  subtitle,
  actions,
}: {
  title: string
  titleSuffix?: ReactNode
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <header className="page-header">
      <div>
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
