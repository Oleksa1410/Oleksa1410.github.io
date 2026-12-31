import { formatMoneyShort, formatMonthShort } from '../lib/chart'
import type { MonthPoint } from '../lib/budget'

export function TrendChart({ points }: { points: MonthPoint[] }) {
  const max = Math.max(
    1,
    ...points.flatMap((point) => [point.income, point.expense]),
  )
  const peak = points.reduce(
    (best, point) =>
      point.income + point.expense > best.income + best.expense ? point : best,
    points[0] ?? { monthKey: '', income: 0, expense: 0, balance: 0 },
  )

  return (
    <div className="trend">
      <div className="trend-legend">
        <span>
          <i className="trend-swatch income" /> Дохід
        </span>
        <span>
          <i className="trend-swatch expense" /> Витрати
        </span>
      </div>
      <div className="trend-bars" role="img" aria-label="Динаміка доходів і витрат за останні місяці">
        {points.map((point) => (
          <div className="trend-month" key={point.monthKey}>
            <div className="trend-bar-pair">
              <span
                className="trend-bar income"
                style={{
                  height: `${Math.max(2, (point.income / max) * 100)}%`,
                }}
                title={`${formatMonthShort(point.monthKey)}: дохід ${formatMoneyShort(point.income)}`}
              />
              <span
                className="trend-bar expense"
                style={{
                  height: `${Math.max(2, (point.expense / max) * 100)}%`,
                }}
                title={`${formatMonthShort(point.monthKey)}: витрати ${formatMoneyShort(point.expense)}`}
              />
            </div>
            <span className="trend-label">{formatMonthShort(point.monthKey)}</span>
          </div>
        ))}
      </div>
      {points.length > 0 && (
        <p className="trend-caption">
          Найактивніший місяць — {formatMonthShort(peak.monthKey)}:{' '}
          {formatMoneyShort(peak.income + peak.expense)} обороту.
        </p>
      )}
    </div>
  )
}
