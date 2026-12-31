const MONTH_KEY_RE = /^\d{4}-\d{2}$/

/** Local date as YYYY-MM-DD (never UTC-shifted). */
export function dateToISO(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayISO(): string {
  return dateToISO(new Date())
}

/** Local date from YYYY-MM-DD without the UTC-midnight pitfall. */
export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function monthKeyOf(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function monthKeyOfISO(iso: string): string {
  return iso.slice(0, 7)
}

export function currentMonthKey(): string {
  return monthKeyOf(new Date())
}

export function monthStartDate(monthKey: string): Date {
  const [y, m] = monthKey.split('-').map(Number)
  return new Date(y, m - 1, 1)
}

/** First day of a month as YYYY-MM-DD, used for the budgets.month column. */
export function monthStartISO(monthKey: string): string {
  return `${monthKey}-01`
}

export function shiftMonth(monthKey: string, delta: number): string {
  if (!MONTH_KEY_RE.test(monthKey)) return currentMonthKey()
  const date = monthStartDate(monthKey)
  date.setMonth(date.getMonth() + delta)
  return monthKeyOf(date)
}

export function formatMonth(monthKey: string): string {
  const date = monthStartDate(monthKey)
  const text = new Intl.DateTimeFormat('uk-UA', {
    month: 'long',
    year: 'numeric',
  }).format(date)
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatMonthShort(monthKey: string): string {
  return new Intl.DateTimeFormat('uk-UA', {
    month: 'short',
    year: '2-digit',
  }).format(monthStartDate(monthKey))
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parseISODate(iso))
}

export function formatDateTime(timestamp: string): string {
  const date = new Date(timestamp)
  return new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatDay(iso: string): string {
  return new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'short',
  }).format(parseISODate(iso))
}

export function weekday(iso: string): string {
  return new Intl.DateTimeFormat('uk-UA', { weekday: 'long' }).format(
    parseISODate(iso),
  )
}

export function isInMonth(iso: string, monthKey: string): boolean {
  return iso.startsWith(monthKey)
}

/** Default date for a transaction form when a particular month is open. */
export function defaultDateForMonth(monthKey: string): string {
  const today = todayISO()
  if (today.startsWith(monthKey)) return today
  return monthStartISO(monthKey)
}

export function daysInMonth(monthKey: string): number {
  const date = monthStartDate(monthKey)
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
}
