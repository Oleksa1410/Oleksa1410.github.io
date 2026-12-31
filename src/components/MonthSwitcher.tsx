import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  currentMonthKey,
  formatMonth,
  shiftMonth,
} from '../lib/dates'

export function MonthSwitcher({
  monthKey,
  onChange,
}: {
  monthKey: string
  onChange: (monthKey: string) => void
}) {
  const isCurrent = monthKey === currentMonthKey()
  return (
    <div className="month-switcher">
      <button
        type="button"
        className="icon-btn"
        onClick={() => onChange(shiftMonth(monthKey, -1))}
        aria-label="Попередній місяць"
      >
        <ChevronLeft size={18} />
      </button>
      <span className="month-label">{formatMonth(monthKey)}</span>
      <button
        type="button"
        className="icon-btn"
        onClick={() => onChange(shiftMonth(monthKey, 1))}
        aria-label="Наступний місяць"
      >
        <ChevronRight size={18} />
      </button>
      {!isCurrent && (
        <button
          type="button"
          className="btn btn-ghost btn-sm month-today"
          onClick={() => onChange(currentMonthKey())}
        >
          Цей місяць
        </button>
      )}
    </div>
  )
}
