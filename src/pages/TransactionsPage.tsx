import { useMemo, useState } from 'react'
import {
  ArrowDownLeft,
  ArrowUpRight,
  FilterX,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Trash2,
} from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { MonthSwitcher } from '../components/MonthSwitcher'
import { PageHeader } from '../components/PageHeader'
import { TransactionFormModal } from '../components/TransactionFormModal'
import { CategoryIcon } from '../components/CategoryIcon'
import { useToast } from '../components/Toast'
import {
  monthTransactions,
  roundMoney,
  summarize,
} from '../lib/budget'
import { accountFundsInCurrency } from '../lib/accounts'
import {
  currentMonthKey,
  defaultDateForMonth,
  formatDay,
  formatMonth,
  weekday,
} from '../lib/dates'
import { BASE_CURRENCY } from '../lib/currency'
import { formatMoney } from '../lib/format'
import { useCurrencyRates } from '../state/CurrencyRatesContext'
import { useData } from '../state/DataContext'
import type { Transaction, TxKind } from '../lib/types'

type TypeFilter = 'all' | TxKind

export function TransactionsPage() {
  const {
    categories,
    transactions,
    accounts,
    accountEntries,
    deleteTransaction,
  } = useData()
  const { rates, ratesLoading } = useCurrencyRates()
  const { push } = useToast()
  const [monthKey, setMonthKey] = useState(currentMonthKey())
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [deleting, setDeleting] = useState<Transaction | null>(null)

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )

  const monthTx = useMemo(
    () => monthTransactions(transactions, monthKey),
    [monthKey, transactions],
  )
  const summary = useMemo(() => summarize(monthTx), [monthTx])
  const accountFunds = useMemo(
    () =>
      accountFundsInCurrency(
        accounts,
        accountEntries,
        BASE_CURRENCY,
        rates?.rates ?? null,
      ),
    [accountEntries, accounts, rates],
  )
  const totalBalance = roundMoney(summary.balance + accountFunds.total)
  const hasAccounts = accounts.length > 0
  const balanceIsApproximate = accountFunds.convertedCurrencies.length > 0
  const balanceHasMissingRates = accountFunds.missingCurrencies.length > 0
  const balanceCaption = !hasAccounts
    ? null
    : balanceHasMissingRates
      ? ratesLoading
        ? 'з рахунками · завантажуємо курс NBP…'
        : 'з рахунками · курс NBP недоступний'
      : balanceIsApproximate
        ? 'з рахунками · курс NBP'
        : 'з рахунками'
  const balanceTitle = hasAccounts
    ? `Доходи − витрати за вибраний місяць + поточні залишки на рахунках${
        balanceIsApproximate
          ? '; іноземні валюти — за курсом NBP'
          : ''
      }${
        balanceHasMissingRates
          ? '; частину рахунків не додано через відсутність курсу NBP'
          : ''
      }`
    : 'Доходи мінус витрати за вибраний місяць'

  const hasFilters =
    query.trim() !== '' || typeFilter !== 'all' || categoryFilter !== 'all'

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return monthTx.filter((transaction) => {
      if (typeFilter !== 'all' && transaction.type !== typeFilter) return false
      if (
        categoryFilter !== 'all' &&
        transaction.category_id !== categoryFilter
      ) {
        return false
      }
      if (!needle) return true
      const category = transaction.category_id
        ? categoryById.get(transaction.category_id)
        : undefined
      return (
        (transaction.note ?? '').toLowerCase().includes(needle) ||
        (category?.name ?? '').toLowerCase().includes(needle)
      )
    })
  }, [categoryById, categoryFilter, monthTx, query, typeFilter])

  const groups = useMemo(() => {
    const result: Array<{
      date: string
      items: Transaction[]
    }> = []
    for (const transaction of filtered) {
      const last = result[result.length - 1]
      if (last && last.date === transaction.occurred_on) {
        last.items.push(transaction)
      } else {
        result.push({ date: transaction.occurred_on, items: [transaction] })
      }
    }
    return result
  }, [filtered])

  const clearFilters = () => {
    setQuery('')
    setTypeFilter('all')
    setCategoryFilter('all')
  }

  return (
    <>
      <PageHeader
        eyebrow={formatMonth(monthKey)}
        title="Операції"
        subtitle="Усі доходи й витрати сім’ї за вибраний місяць."
        actions={
          <>
            <MonthSwitcher monthKey={monthKey} onChange={setMonthKey} />
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setAddOpen(true)}
            >
              <Plus size={18} />
              Додати операцію
            </button>
          </>
        }
      />

      <section className="summary-strip" aria-label="Підсумки місяця">
        <div className="summary-item income">
          <span className="summary-icon" aria-hidden="true">
            <ArrowUpRight size={18} />
          </span>
          <div>
            <span>Доходи</span>
            <strong>{formatMoney(summary.income)}</strong>
          </div>
        </div>
        <div className="summary-item expense">
          <span className="summary-icon" aria-hidden="true">
            <ArrowDownLeft size={18} />
          </span>
          <div>
            <span>Витрати</span>
            <strong>{formatMoney(summary.expense)}</strong>
          </div>
        </div>
        <div
          className={`summary-item balance${totalBalance < 0 ? ' negative' : ''}`}
        >
          <span title={balanceTitle}>Баланс</span>
          <strong title={balanceTitle}>
            {balanceIsApproximate ? '≈ ' : ''}
            {formatMoney(totalBalance)}
          </strong>
          {balanceCaption && (
            <small className="summary-balance-caption">{balanceCaption}</small>
          )}
        </div>
      </section>

      <div className="panel operations-panel">
        <div className="toolbar">
          <label className="search-field">
            <Search size={17} aria-hidden="true" />
            <span className="sr-only">Пошук операцій</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Пошук за категорією або коментарем"
            />
          </label>

          <div className="segmented" role="group" aria-label="Фільтр за типом">
            {(
              [
                ['all', 'Усі'],
                ['expense', 'Витрати'],
                ['income', 'Доходи'],
              ] as Array<[TypeFilter, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={typeFilter === value ? 'active' : ''}
                onClick={() => setTypeFilter(value)}
                aria-pressed={typeFilter === value}
              >
                {label}
              </button>
            ))}
          </div>

          <label className="select-filter">
            <span className="sr-only">Фільтр за категорією</span>
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="all">Усі категорії</option>
              <optgroup label="Витрати">
                {categories
                  .filter((category) => category.kind === 'expense')
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.icon} {category.name}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Доходи">
                {categories
                  .filter((category) => category.kind === 'income')
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.icon} {category.name}
                    </option>
                  ))}
              </optgroup>
            </select>
          </label>

          {hasFilters && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={clearFilters}
            >
              <FilterX size={16} />
              Скинути
            </button>
          )}
        </div>

        {monthTx.length === 0 ? (
          <EmptyState
            icon={<ReceiptText size={26} />}
            title="У цьому місяці ще немає операцій"
            text="Додайте першу витрату або дохід — і вони з’являться в цьому списку."
            action={
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setAddOpen(true)}
              >
                <Plus size={17} />
                Додати операцію
              </button>
            }
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Search size={26} />}
            title="Нічого не знайдено"
            text="Спробуйте змінити пошук або скинути фільтри."
            action={
              <button
                type="button"
                className="btn btn-secondary"
                onClick={clearFilters}
              >
                Скинути фільтри
              </button>
            }
          />
        ) : (
          <div className="tx-groups">
            {groups.map((group) => (
              <section className="tx-day" key={group.date}>
                <header className="tx-day-head">
                  <div>
                    <strong>{formatDay(group.date)}</strong>
                    <span>{weekday(group.date)}</span>
                  </div>
                  <small>
                    {group.items.length}{' '}
                    {group.items.length === 1 ? 'операція' : 'операцій'}
                  </small>
                </header>
                <div className="tx-list">
                  {group.items.map((transaction) => {
                    const category = transaction.category_id
                      ? categoryById.get(transaction.category_id)
                      : undefined
                    return (
                      <article className="tx-row" key={transaction.id}>
                        <CategoryIcon category={category} size="md" />
                        <div className="tx-copy">
                          <strong>{category?.name ?? 'Без категорії'}</strong>
                          <span>
                            {transaction.note || 'Без коментаря'}
                          </span>
                        </div>
                        <strong
                          className={
                            transaction.type === 'income'
                              ? 'money money-income'
                              : 'money money-expense'
                          }
                        >
                          {transaction.type === 'income'
                            ? formatMoney(transaction.amount, { sign: 'always' })
                            : formatMoney(-transaction.amount)}
                        </strong>
                        <div className="tx-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => {
                              setAddOpen(false)
                              setEditing(transaction)
                            }}
                            aria-label="Редагувати операцію"
                            title="Редагувати"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            onClick={() => setDeleting(transaction)}
                            aria-label="Видалити операцію"
                            title="Видалити"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <TransactionFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        initialDate={defaultDateForMonth(monthKey)}
      />
      <TransactionFormModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        transaction={editing}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Видалити операцію?"
        message={
          deleting
            ? `${deleting.type === 'income' ? 'Дохід' : 'Витрата'} на ${formatMoney(deleting.amount)} буде видалено назавжди.`
            : ''
        }
        confirmLabel="Видалити"
        onConfirm={async () => {
          if (!deleting) return
          await deleteTransaction(deleting.id)
          push('Операцію видалено')
          setDeleting(null)
        }}
        onClose={() => setDeleting(null)}
      />
    </>
  )
}
