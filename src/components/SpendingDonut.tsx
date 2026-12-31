import { formatMoney, percent } from '../lib/format'
import type { CategorySpending } from '../lib/budget'

export function SpendingDonut({
  items,
  total,
}: {
  items: CategorySpending[]
  total: number
}) {
  const top = items.slice(0, 6)
  const rest = items.slice(6)
  const segments =
    rest.length > 0
      ? [
          ...top,
          {
            categoryId: 'rest',
            name: 'Інші категорії',
            icon: '📦',
            color: '#8D99AE',
            total: rest.reduce((sum, item) => sum + item.total, 0),
            share: rest.reduce((sum, item) => sum + item.share, 0),
          },
        ]
      : top

  let offset = 0

  if (segments.length === 0) {
    return (
      <div className="donut-empty">
        <div className="donut-wrap">
          <svg viewBox="0 0 176 176" className="donut" aria-hidden="true">
            <circle cx="88" cy="88" r="68" className="donut-track" />
          </svg>
          <div className="donut-center">
            <span>Витрати</span>
            <strong>{formatMoney(0)}</strong>
          </div>
        </div>
        <p>У цьому місяці ще немає витрат.</p>
      </div>
    )
  }

  return (
    <div className="donut-layout">
      <div className="donut-wrap">
        <svg
          viewBox="0 0 176 176"
          className="donut"
          role="img"
          aria-label={`Розподіл витрат: ${items.length} категорій`}
        >
          <circle cx="88" cy="88" r="68" className="donut-track" />
          <g transform="rotate(-90 88 88)">
            {segments.map((segment) => {
              const dashOffset = -offset
              offset += segment.share
              return (
                <circle
                  key={segment.categoryId ?? segment.name}
                  cx="88"
                  cy="88"
                  r="68"
                  className="donut-segment"
                  stroke={segment.color}
                  pathLength={100}
                  strokeDasharray={`${Math.max(segment.share - 0.8, 0.4)} 100`}
                  strokeDashoffset={dashOffset}
                />
              )
            })}
          </g>
        </svg>
        <div className="donut-center">
          <span>Витрати</span>
          <strong>{formatMoney(total)}</strong>
        </div>
      </div>

      <ul className="donut-legend">
        {segments.map((segment) => (
          <li key={segment.categoryId ?? segment.name}>
            <span
              className="legend-dot"
              style={{ backgroundColor: segment.color }}
              aria-hidden="true"
            />
            <span className="legend-name">
              {segment.icon} {segment.name}
            </span>
            <span className="legend-share">{percent(segment.share)}</span>
            <strong>{formatMoney(segment.total)}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}
