import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import {
  DEFAULT_EQUIVALENT_CURRENCY,
  isEquivalentCurrency,
  type EquivalentCurrency,
} from '../lib/currency'
import {
  fetchNbpRates,
  isRatesFresh,
  readCachedRates,
  saveCachedRates,
  type ExchangeRates,
} from '../lib/exchangeRates'

const DISPLAY_CURRENCY_KEY = 'family-budget-equivalent-currency'
const RATES_CHECK_INTERVAL_MS = 30 * 60 * 1000

interface CurrencyRatesContextValue {
  rates: ExchangeRates | null
  ratesLoading: boolean
  ratesError: string | null
  refreshRates: () => void
  displayCurrency: EquivalentCurrency
  setDisplayCurrency: (currency: EquivalentCurrency) => void
}

const CurrencyRatesContext = createContext<CurrencyRatesContextValue | null>(
  null,
)

function readDisplayCurrency(): EquivalentCurrency {
  if (typeof window === 'undefined') return DEFAULT_EQUIVALENT_CURRENCY
  try {
    const stored = window.localStorage.getItem(DISPLAY_CURRENCY_KEY)
    return isEquivalentCurrency(stored)
      ? stored
      : DEFAULT_EQUIVALENT_CURRENCY
  } catch {
    return DEFAULT_EQUIVALENT_CURRENCY
  }
}

export function CurrencyRatesProvider({ children }: { children: ReactNode }) {
  const [initialRates] = useState<ExchangeRates | null>(() =>
    readCachedRates(),
  )
  const [rates, setRates] = useState<ExchangeRates | null>(initialRates)
  const [ratesLoading, setRatesLoading] = useState(
    () => !initialRates || !isRatesFresh(initialRates),
  )
  const [ratesError, setRatesError] = useState<string | null>(null)
  const [displayCurrency, setDisplayCurrencyState] =
    useState<EquivalentCurrency>(() => readDisplayCurrency())
  const loadStarted = useRef(false)
  const loadingRef = useRef(false)

  const loadRates = useCallback(async () => {
    if (loadingRef.current) return
    loadingRef.current = true
    setRatesLoading(true)
    setRatesError(null)
    try {
      const fresh = await fetchNbpRates()
      saveCachedRates(fresh)
      setRates(fresh)
    } catch {
      setRatesError(
        'Не вдалося завантажити курс NBP. Перевірте з’єднання й спробуйте ще раз.',
      )
    } finally {
      loadingRef.current = false
      setRatesLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialRates && isRatesFresh(initialRates)) return
    if (loadStarted.current) return
    loadStarted.current = true
    void loadRates()
  }, [initialRates, loadRates])

  // Keep the NBP table fresh while the app is open: check periodically, when
  // the tab regains visibility/focus and when the browser comes back online.
  useEffect(() => {
    const checkFreshness = () => {
      if (document.visibilityState !== 'visible') return
      if (loadingRef.current) return
      if (rates && isRatesFresh(rates)) return
      void loadRates()
    }

    const interval = window.setInterval(
      checkFreshness,
      RATES_CHECK_INTERVAL_MS,
    )
    const onFocus = () => checkFreshness()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkFreshness()
    }
    const onOnline = () => checkFreshness()

    window.addEventListener('focus', onFocus)
    window.addEventListener('online', onOnline)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [loadRates, rates])

  useEffect(() => {
    const syncCurrency = (event: StorageEvent) => {
      if (
        event.key === DISPLAY_CURRENCY_KEY &&
        isEquivalentCurrency(event.newValue)
      ) {
        setDisplayCurrencyState(event.newValue)
      }
    }
    window.addEventListener('storage', syncCurrency)
    return () => window.removeEventListener('storage', syncCurrency)
  }, [])

  const setDisplayCurrency = useCallback(
    (currency: EquivalentCurrency) => {
      setDisplayCurrencyState(currency)
      try {
        window.localStorage.setItem(DISPLAY_CURRENCY_KEY, currency)
      } catch {
        // Keep the choice for this tab even if storage is unavailable.
      }
    },
    [],
  )

  const refreshRates = useCallback(() => {
    void loadRates()
  }, [loadRates])

  const value = useMemo<CurrencyRatesContextValue>(
    () => ({
      rates,
      ratesLoading,
      ratesError,
      refreshRates,
      displayCurrency,
      setDisplayCurrency,
    }),
    [
      displayCurrency,
      rates,
      ratesError,
      ratesLoading,
      refreshRates,
      setDisplayCurrency,
    ],
  )

  return (
    <CurrencyRatesContext.Provider value={value}>
      {children}
    </CurrencyRatesContext.Provider>
  )
}

export function useCurrencyRates(): CurrencyRatesContextValue {
  const value = useContext(CurrencyRatesContext)
  if (!value) {
    throw new Error(
      'useCurrencyRates must be used inside CurrencyRatesProvider',
    )
  }
  return value
}
