import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CircleDollarSign,
  CircleHelp,
  PiggyBank,
  Plus,
  ReceiptText,
  Target,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { EmptyState } from '../components/EmptyState'
import { CategoryIcon } from '../components/CategoryIcon'
import { FloatingHint } from '../components/FloatingHint'
import { MonthSwitcher } from '../components/MonthSwitcher'
import { PageHeader } from '../components/PageHeader'
import { SavingsEquivalentInline } from '../components/SavingsEquivalent'
import { SpendingDonut } from '../components/SpendingDonut'
import { TransactionFormModal } from '../components/TransactionFormModal'
import { TrendChart } from '../components/TrendChart'
import {
  budgetProgress,
  expenseBreakdown,
  monthTransactions,
  monthlyTrend,
  roundMoney,
  summarize,
  totalBudget,
  totalSpentWithBudgets,
} from '../lib/budget'
import { accountFundsInCurrency } from '../lib/accounts'
import {
  currentMonthKey,
  defaultDateForMonth,
  formatDay,
  formatMonth,
  shiftMonth,
} from '../lib/dates'
import { BASE_CURRENCY, formatCurrency } from '../lib/currency'
import { formatMoney, percent } from '../lib/format'
import { pluralizeUk } from '../lib/plural'
import { savingsOverview } from '../lib/savings'
import { useAuth } from '../state/AuthContext'
import { useCurrencyRates } from '../state/CurrencyRatesContext'
import { useData } from '../state/DataContext'

export function DashboardPage() {
  const { member } = useAuth()
  const {
    categories,
    transactions,
    budgets,
    savingsGoals,
    savingsContributions,
    accounts,
    accountEntries,
    members,
  } = useData()
  const { rates, ratesLoading } = useCurrencyRates()
  const [monthKey, setMonthKey] = useState(currentMonthKey())
  const [addOpen, setAddOpen] = useState(false)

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
  const previous = useMemo(
    () =>
      summarize(
        monthTransactions(transactions, shiftMonth(monthKey, -1)),
      ),
    [monthKey, transactions],
  )
  const spending = useMemo(
    () => expenseBreakdown(monthTx, categories),
    [categories, monthTx],
  )
  const progress = useMemo(
    () => budgetProgress(budgets, transactions, categories, monthKey),
    [budgets, categories, monthKey, transactions],
  )
  const trend = useMemo(
    () => monthlyTrend(transactions, monthKey, 6),
    [monthKey, transactions],
  )
  const savings = useMemo(
    () => savingsOverview(savingsGoals, savingsContributions),
    [savingsContributions, savingsGoals],
  )
  const recent = monthTx.slice(0, 5)
  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )
  const budgetedTotal = totalBudget(progress)
  const budgetSpent = totalSpentWithBudgets(progress)
  const budgetPercent =
    budgetedTotal > 0 ? (budgetSpent / budgetedTotal) * 100 : 0
  const familyName = member?.display_name
  const partnerCount = Math.max(0, members.length - 1)
  const currentYear = new Date().getFullYear()

  const incomeCount = monthTx.filter((item) => item.type === 'income').length
  const expenseCount = monthTx.filter((item) => item.type === 'expense').length
  const balanceCaption = !hasAccounts
    ? 'Доходи мінус витрати'
    : balanceHasMissingRates
      ? ratesLoading
        ? 'Доходи − витрати + рахунки (завантажуємо курс NBP…)'
        : 'Доходи − витрати + рахунки (курс NBP недоступний)'
      : balanceIsApproximate
        ? 'Доходи − витрати + рахунки (курс NBP)'
        : 'Доходи − витрати + рахунки'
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

  return (
    <>
      <PageHeader
        eyebrow="Огляд"
        title="Сімейний бюджет"
        titleSuffix={currentYear}
        subtitle={
          familyName
            ? `Вітаємо, ${familyName}. ${
                partnerCount > 0
                  ? `Разом із вами бюджет веде ще ${partnerCount === 1 ? 'одна людина' : `${partnerCount} людей`}.`
                  : 'Додайте перші операції — і побачите, як гроші рухаються протягом місяця.'
              }`
            : 'Підсумки доходів, витрат і лімітів за обраний місяць.'
        }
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

      <section className="stats-grid" aria-label="Підсумки місяця">
        <article className="stat-card stat-income">
          <div className="stat-top">
            <span>Доходи</span>
            <span className="stat-icon" aria-hidden="true">
              <TrendingUp size={18} />
            </span>
          </div>
          <strong>{formatMoney(summary.income)}</strong>
          <small>
            {incomeCount > 0
              ? `${incomeCount} ${incomeCount === 1 ? 'надходження' : 'надходжень'} за місяць`
              : `Минулого місяця: ${formatMoney(previous.income)}`}
          </small>
        </article>

        <article className="stat-card stat-expense">
          <div className="stat-top">
            <span>Витрати</span>
            <span className="stat-icon" aria-hidden="true">
              <TrendingDown size={18} />
            </span>
          </div>
          <strong>{formatMoney(summary.expense)}</strong>
          <small>
            {expenseCount > 0
              ? `${expenseCount} ${expenseCount === 1 ? 'витрата' : 'витрат'} за місяць`
              : `Минулого місяця: ${formatMoney(previous.expense)}`}
          </small>
        </article>

        <article
          className={`stat-card ${totalBalance >= 0 ? 'stat-balance' : 'stat-negative'}`}
        >
          <div className="stat-top">
            <span>Баланс</span>
            <span className="stat-icon" aria-hidden="true">
              <Wallet size={18} />
            </span>
          </div>
          <strong title={balanceTitle}>
            {balanceIsApproximate ? '≈ ' : ''}
            {formatMoney(totalBalance)}
          </strong>
          <small>{balanceCaption}</small>
        </article>

        <article className="stat-card stat-savings">
          <div className="stat-top">
            <span className="stat-label">
              <span>Норма заощаджень</span>
              <FloatingHint
                content={
                  <>
                    <strong>Норма заощаджень</strong>
                    <p>
                      Це частка доходу за вибраний місяць, яка залишилася після
                      витрат: (доходи − витрати) ÷ доходи. Показник допомагає
                      оцінити, скільки доходу ви не витратили; це не сума на
                      рахунках чи у скарбничках.
                    </p>
                  </>
                }
              >
                <button
                  type="button"
                  className="stat-info-btn"
                  aria-label="Що таке норма заощаджень?"
                >
                  <CircleHelp size={15} aria-hidden="true" />
                </button>
              </FloatingHint>
            </span>
            <span className="stat-icon" aria-hidden="true">
              <PiggyBank size={18} />
            </span>
          </div>
          <strong>{percent(summary.savingsRate)}</strong>
          <small>
            {summary.income > 0
              ? 'Частка доходу, що залишилася'
              : 'З’явиться після першого доходу'}
          </small>
        </article>
      </section>

      <section
        className="panel savings-dashboard-panel"
        aria-label="Скарбнички"
      >
        <div className="panel-head">
          <div>
            <h2>Скарбнички</h2>
            <p>Відкладено на конкретні речі — окремо від місячних витрат</p>
          </div>
          <Link to="/savings" className="panel-link">
            Усі скарбнички <ArrowRight size={15} />
          </Link>
        </div>

        {savings.totalGoals === 0 ? (
          <EmptyState
            icon={<PiggyBank size={24} />}
            title="Скарбничок ще немає"
            text="Створіть скарбничку на відпустку, техніку чи подушку безпеки — і додавайте внески, щоб бачити прогрес."
            action={
              <Link to="/savings" className="btn btn-secondary">
                Додати скарбничку
              </Link>
            }
          />
        ) : (
          <div className="savings-dashboard">
            <div className="savings-dashboard-summary">
              <span>Відкладено</span>
              <div className="savings-total-list">
                {savings.currencies.map((item) => (
                  <div className="savings-total-row" key={item.currency}>
                    <strong>
                      {formatCurrency(item.saved, item.currency)}
                    </strong>
                    <small>{item.currency}</small>
                  </div>
                ))}
              </div>
              <small>
                {pluralizeUk(
                  savings.activeGoals,
                  'активна',
                  'активні',
                  'активних',
                )}
                {savings.completedGoals > 0
                  ? ` · ${savings.completedGoals} заповнено`
                  : ''}
              </small>
              <SavingsEquivalentInline currencies={savings.currencies} />
            </div>
            <div className="savings-dashboard-goals">
              {savings.rows.slice(0, 3).map((row) => (
                <Link
                  to="/savings"
                  className="savings-mini"
                  key={row.goal.id}
                >
                  <CategoryIcon
                    category={{
                      icon: row.goal.icon,
                      color: row.goal.color,
                    }}
                    size="sm"
                  />
                  <span className="savings-mini-copy">
                    <strong>{row.goal.name}</strong>
                    <small>
                      {formatCurrency(row.saved, row.goal.currency)}
                      {row.hasTarget
                        ? ` з ${formatCurrency(row.goal.target_amount, row.goal.currency)}`
                        : ' · без цільової суми'}
                    </small>
                  </span>
                  <span className="savings-mini-percent">
                    {row.hasTarget ? percent(row.progress) : '—'}
                  </span>
                  {row.hasTarget && (
                    <div className="progress-track progress-track-sm">
                      <span
                        className="progress-fill"
                        style={{
                          width: `${Math.min(100, row.progress)}%`,
                          background: row.goal.color,
                        }}
                      />
                    </div>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Куди йдуть гроші</h2>
              <p>Структура витрат за {formatMonth(monthKey).toLowerCase()}</p>
            </div>
            <Link to="/transactions" className="panel-link">
              Усі операції <ArrowRight size={15} />
            </Link>
          </div>
          <SpendingDonut items={spending} total={summary.expense} />
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Бюджети</h2>
              <p>Скільки заплановано й скільки вже витрачено</p>
            </div>
            <Link to="/budgets" className="panel-link">
              Керувати <ArrowRight size={15} />
            </Link>
          </div>

          {progress.length === 0 ? (
            <EmptyState
              icon={<Target size={24} />}
              title="Лімітів на цей місяць ще немає"
              text="Поставте ліміт для кількох категорій — і бачте перевитрати заздалегідь."
              action={
                <Link to="/budgets" className="btn btn-secondary">
                  Додати ліміти
                </Link>
              }
            />
          ) : (
            <div className="budget-overview">
              <div className="budget-total">
                <div>
                  <span>Витрачено з бюджету</span>
                  <strong>
                    {formatMoney(budgetSpent)}{' '}
                    <small>із {formatMoney(budgetedTotal)}</small>
                  </strong>
                </div>
                <span className={budgetPercent > 100 ? 'badge badge-danger' : 'badge'}>
                  {percent(budgetPercent)}
                </span>
              </div>
              <div className="progress-track">
                <span
                  className={budgetPercent > 100 ? 'progress-fill over' : 'progress-fill'}
                  style={{ width: `${Math.min(100, budgetPercent)}%` }}
                />
              </div>

              <div className="budget-mini-list">
                {progress.slice(0, 3).map((item) => (
                  <div className="budget-mini" key={item.budget.id}>
                    <CategoryIcon category={item.category} size="sm" />
                    <div className="budget-mini-main">
                      <div>
                        <strong>{item.category?.name ?? 'Без категорії'}</strong>
                        <span>
                          {formatMoney(item.spent)} з {formatMoney(item.budget.amount)}
                        </span>
                      </div>
                      <div className="progress-track progress-track-sm">
                        <span
                          className={item.overdrawn ? 'progress-fill over' : 'progress-fill'}
                          style={{ width: `${Math.min(100, item.usedPercent)}%` }}
                        />
                      </div>
                    </div>
                    <span
                      className={item.overdrawn ? 'budget-diff over' : 'budget-diff'}
                    >
                      {item.overdrawn
                        ? `+${formatMoney(Math.abs(item.remaining))}`
                        : formatMoney(item.remaining)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Динаміка</h2>
              <p>Доходи й витрати за останні пів року</p>
            </div>
          </div>
          <TrendChart points={trend} />
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Останні операції</h2>
              <p>Свіже — зверху</p>
            </div>
            <Link to="/transactions" className="panel-link">
              Усі <ArrowRight size={15} />
            </Link>
          </div>

          {recent.length === 0 ? (
            <EmptyState
              icon={<ReceiptText size={24} />}
              title="У цьому місяці операцій ще немає"
              text="Почніть із найбільшої витрати або першого доходу — далі буде легше."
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
          ) : (
            <div className="recent-list">
              {recent.map((transaction) => {
                const category = transaction.category_id
                  ? categoryById.get(transaction.category_id)
                  : undefined
                return (
                  <Link
                    to="/transactions"
                    className="recent-row"
                    key={transaction.id}
                  >
                    <CategoryIcon category={category} size="sm" />
                    <span className="recent-copy">
                      <strong>{category?.name ?? 'Без категорії'}</strong>
                      <small>
                        {formatDay(transaction.occurred_on)}
                        {transaction.note ? ` · ${transaction.note}` : ''}
                      </small>
                    </span>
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
                  </Link>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <div className="dashboard-footnote">
        <CircleDollarSign size={16} aria-hidden="true" />
        <span>
          Дані доступні лише учасникам вашого сімейного бюджету.
        </span>
      </div>

      <TransactionFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        initialDate={defaultDateForMonth(monthKey)}
      />
    </>
  )
}
