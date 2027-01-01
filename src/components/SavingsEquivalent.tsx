import { RefreshCw } from 'lucide-react'
import {
  CURRENCY_META,
  EQUIVALENT_CURRENCIES,
  formatCurrency,
} from '../lib/currency'
import { formatDate } from '../lib/dates'
import { equivalentTotals } from '../lib/exchangeRates'
import { percent } from '../lib/format'
import type { CurrencySavingsTotals } from '../lib/savings'
import { useCurrencyRates } from '../state/CurrencyRatesContext'

function EquivalentCurrencyToggle({ compact = false }: { compact?: boolean }) {
  const { displayCurrency, setDisplayCurrency } = useCurrencyRates()

  return (
    <div
      className={`equivalent-toggle${compact ? ' equivalent-toggle-compact' : ''}`}
      role="group"
      aria-label="Валюта загального еквівалента"
    >
      {EQUIVALENT_CURRENCIES.map((currency) => (
        <button
          key={currency}
          type="button"
          className={displayCurrency === currency ? 'active' : ''}
          onClick={() => setDisplayCurrency(currency)}
          aria-pressed={displayCurrency === currency}
          title={CURRENCY_META[currency].name}
        >
          <strong>{CURRENCY_META[currency].symbol}</strong>
          <span>{currency}</span>
        </button>
      ))}
    </div>
  )
}

export function SavingsEquivalentPanel({
  currencies,
}: {
  currencies: CurrencySavingsTotals[]
}) {
  const {
    rates,
    ratesLoading,
    ratesError,
    refreshRates,
    displayCurrency,
  } = useCurrencyRates()

  if (currencies.length === 0) return null

  const equivalent = rates
    ? equivalentTotals(currencies, displayCurrency, rates.rates)
    : null

  return (
    <section
      className="panel savings-equivalent"
      aria-labelledby="savings-equivalent-title"
      aria-busy={ratesLoading && !equivalent}
    >
      <div className="panel-head savings-equivalent-head">
        <div>
          <span className="savings-equivalent-eyebrow">
            Загальний еквівалент
          </span>
          <h2 id="savings-equivalent-title">Усі скарбнички разом</h2>
        </div>
        <div className="equivalent-controls">
          <span>Показувати в</span>
          <EquivalentCurrencyToggle />
        </div>
      </div>

      {equivalent && rates ? (
        <>
          <div className="savings-equivalent-values">
            <div className="savings-equivalent-primary">
              <span>Відкладено</span>
              <strong>
                ≈ {formatCurrency(equivalent.saved, displayCurrency)}
              </strong>
            </div>
            <div>
              <span>Загальна сума</span>
              <strong>
                ≈ {formatCurrency(equivalent.target, displayCurrency)}
              </strong>
            </div>
            <div>
              <span>Залишилось</span>
              <strong>
                ≈ {formatCurrency(equivalent.remaining, displayCurrency)}
              </strong>
            </div>
          </div>

          <div className="progress-track savings-equivalent-progress">
            <span
              className="progress-fill"
              style={{
                width: `${Math.min(100, equivalent.progress)}%`,
              }}
            />
          </div>

          <div className="savings-equivalent-foot">
            <span
              title="NBP публікує таблиці в робочі дні; у вихідні та свята діє остання опублікована таблиця."
            >
              {percent(equivalent.progress)} зібрано · курс NBP на{' '}
              {formatDate(rates.effectiveDate)} · оновлюється автоматично
            </span>
            <button
              type="button"
              className="equivalent-refresh"
              onClick={refreshRates}
              disabled={ratesLoading}
              title="Оновити курс NBP зараз (зазвичай оновлюється автоматично)"
            >
              <RefreshCw
                size={14}
                className={ratesLoading ? 'spin' : ''}
                aria-hidden="true"
              />
              Оновити курс
            </button>
          </div>

          {ratesError && (
            <p className="savings-equivalent-warning">
              Курс не оновився — показано останні збережені дані NBP.
            </p>
          )}
        </>
      ) : (
        <div className="savings-equivalent-state">
          {ratesLoading ? (
            <>
              <RefreshCw
                size={16}
                className="spin"
                aria-hidden="true"
              />
              Завантажуємо курс NBP…
            </>
          ) : (
            <>
              <p>
                {ratesError ??
                  'Не вдалося отримати курс NBP для перерахунку.'}
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={refreshRates}
                disabled={ratesLoading}
              >
                Спробувати ще раз
              </button>
            </>
          )}
        </div>
      )}
    </section>
  )
}

export function SavingsEquivalentInline({
  currencies,
}: {
  currencies: CurrencySavingsTotals[]
}) {
  const { rates, displayCurrency } = useCurrencyRates()

  if (!rates || currencies.length === 0) return null

  const equivalent = equivalentTotals(
    currencies,
    displayCurrency,
    rates.rates,
  )
  if (!equivalent) return null

  return (
    <div className="savings-dashboard-equivalent">
      <div className="savings-dashboard-equivalent-head">
        <span title={`Курс NBP на ${formatDate(rates.effectiveDate)}`}>
          Разом ≈
        </span>
        <strong>
          {formatCurrency(equivalent.saved, displayCurrency)}
        </strong>
      </div>
      <EquivalentCurrencyToggle compact />
    </div>
  )
}
