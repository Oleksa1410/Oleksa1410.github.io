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
import { monthStartISO } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { createInviteCode } from '../lib/invite'
import { requireNeon } from '../lib/neon'
import { useAuth } from './AuthContext'
import type {
  Budget,
  Category,
  CategoryInput,
  Invite,
  InviteInput,
  Member,
  Transaction,
  TransactionInput,
} from '../lib/types'

interface DataContextValue {
  loading: boolean
  refreshing: boolean
  hasLoaded: boolean
  error: string | null
  categories: Category[]
  transactions: Transaction[]
  budgets: Budget[]
  members: Member[]
  invites: Invite[]
  refresh: () => Promise<void>
  clearError: () => void
  addTransaction: (input: TransactionInput) => Promise<Transaction>
  updateTransaction: (id: string, input: TransactionInput) => Promise<Transaction>
  deleteTransaction: (id: string) => Promise<void>
  addCategory: (input: CategoryInput) => Promise<Category>
  updateCategory: (id: string, input: CategoryInput) => Promise<Category>
  setCategoryArchived: (id: string, archived: boolean) => Promise<void>
  saveBudget: (
    categoryId: string,
    monthKey: string,
    amount: number,
  ) => Promise<Budget>
  deleteBudget: (id: string) => Promise<void>
  createInvite: (input: InviteInput) => Promise<Invite>
  deleteInvite: (code: string) => Promise<void>
  removeMember: (userId: string) => Promise<void>
}

interface QueryResult {
  data?: unknown
  error?: unknown
}

const DataContext = createContext<DataContextValue | null>(null)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function rows(value: unknown): Record<string, unknown>[] {
  if (!Array.isArray(value)) return []
  return value.filter(isRecord)
}

function singleRow(value: unknown): Record<string, unknown> {
  const row = Array.isArray(value) ? value[0] : value
  if (!isRecord(row)) {
    throw new Error('Порожня відповідь бази даних.')
  }
  return row
}

function numberValue(value: unknown): number {
  if (typeof value === 'number') return value
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function normalizeTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    type: row.type === 'income' ? 'income' : 'expense',
    amount: numberValue(row.amount),
    category_id:
      typeof row.category_id === 'string' ? row.category_id : null,
    occurred_on: String(row.occurred_on),
    note: typeof row.note === 'string' ? row.note : null,
    created_by: typeof row.created_by === 'string' ? row.created_by : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }
}

function normalizeCategory(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    name: String(row.name),
    kind: row.kind === 'income' ? 'income' : 'expense',
    icon: typeof row.icon === 'string' ? row.icon : '📦',
    color: typeof row.color === 'string' ? row.color : '#8D99AE',
    sort_order: numberValue(row.sort_order),
    archived: Boolean(row.archived),
    created_at: String(row.created_at),
  }
}

function normalizeBudget(row: Record<string, unknown>): Budget {
  return {
    id: String(row.id),
    category_id: String(row.category_id),
    month: String(row.month),
    amount: numberValue(row.amount),
    created_by: typeof row.created_by === 'string' ? row.created_by : null,
    created_at: String(row.created_at),
  }
}

function normalizeMember(row: Record<string, unknown>): Member {
  return {
    user_id: String(row.user_id),
    email: typeof row.email === 'string' ? row.email : null,
    display_name: String(row.display_name),
    role: row.role === 'owner' ? 'owner' : 'member',
    created_at: String(row.created_at),
  }
}

function normalizeInvite(row: Record<string, unknown>): Invite {
  return {
    code: String(row.code),
    invited_name: String(row.invited_name),
    invited_email: String(row.invited_email),
    expires_at: String(row.expires_at),
    used_at: typeof row.used_at === 'string' ? row.used_at : null,
    used_by: typeof row.used_by === 'string' ? row.used_by : null,
    created_by: String(row.created_by),
    created_at: String(row.created_at),
  }
}

function sortTransactions(list: Transaction[]): Transaction[] {
  return [...list].sort((a, b) => {
    if (a.occurred_on !== b.occurred_on) {
      return a.occurred_on < b.occurred_on ? 1 : -1
    }
    return a.created_at < b.created_at ? 1 : -1
  })
}

function checkResult(result: QueryResult) {
  if (result.error) {
    throw result.error
  }
  return result.data
}

export function DataProvider({ children }: { children: ReactNode }) {
  const { member: currentMember } = useAuth()
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [budgets, setBudgets] = useState<Budget[]>([])
  const [members, setMembers] = useState<Member[]>([])
  const [invites, setInvites] = useState<Invite[]>([])
  const loadedRef = useRef(false)

  const clearError = useCallback(() => setError(null), [])

  const refresh = useCallback(async () => {
    const client = requireNeon()
    if (loadedRef.current) setRefreshing(true)
    else setLoading(true)
    setError(null)
    try {
      const [
        categoryResult,
        transactionResult,
        budgetResult,
        memberResult,
        inviteResult,
      ] = await Promise.all([
        client
          .from('categories')
          .select('*')
          .order('kind', { ascending: true })
          .order('sort_order', { ascending: true }),
        client
          .from('transactions')
          .select('*')
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false }),
        client.from('budgets').select('*').order('month', { ascending: false }),
        client
          .from('members')
          .select('*')
          .order('created_at', { ascending: true }),
        client
          .from('invites')
          .select('*')
          .order('created_at', { ascending: false }),
      ])

      if (categoryResult.error) throw categoryResult.error
      if (transactionResult.error) throw transactionResult.error
      if (budgetResult.error) throw budgetResult.error
      if (memberResult.error) throw memberResult.error
      // RLS hides invites from non-owners; for them this is an empty list.
      if (inviteResult.error) throw inviteResult.error

      setCategories(rows(categoryResult.data).map(normalizeCategory))
      setTransactions(
        sortTransactions(
          rows(transactionResult.data).map(normalizeTransaction),
        ),
      )
      setBudgets(rows(budgetResult.data).map(normalizeBudget))
      setMembers(rows(memberResult.data).map(normalizeMember))
      setInvites(rows(inviteResult.data).map(normalizeInvite))
      loadedRef.current = true
      setHasLoaded(true)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  // Keep two devices reasonably close without a realtime service: reload
  // when the tab becomes visible again and once a minute while it is open.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh()
    }
    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, 60_000)
    return () => {
      window.removeEventListener('focus', onVisible)
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(interval)
    }
  }, [refresh])

  const addTransaction = useCallback(async (input: TransactionInput) => {
    const client = requireNeon()
    const result = await client
      .from('transactions')
      .insert({
        type: input.type,
        amount: input.amount,
        category_id: input.category_id,
        occurred_on: input.occurred_on,
        note: input.note.trim() || null,
      })
      .select('*')
      .single()
    const row = normalizeTransaction(singleRow(checkResult(result)))
    setTransactions((current) => sortTransactions([row, ...current]))
    return row
  }, [])

  const updateTransaction = useCallback(
    async (id: string, input: TransactionInput) => {
      const client = requireNeon()
      const result = await client
        .from('transactions')
        .update({
          type: input.type,
          amount: input.amount,
          category_id: input.category_id,
          occurred_on: input.occurred_on,
          note: input.note.trim() || null,
        })
        .eq('id', id)
        .select('*')
        .single()
      const row = normalizeTransaction(singleRow(checkResult(result)))
      setTransactions((current) =>
        sortTransactions(current.map((item) => (item.id === id ? row : item))),
      )
      return row
    },
    [],
  )

  const deleteTransaction = useCallback(async (id: string) => {
    const client = requireNeon()
    const result = await client.from('transactions').delete().eq('id', id)
    checkResult(result)
    setTransactions((current) =>
      current.filter((transaction) => transaction.id !== id),
    )
  }, [])

  const addCategory = useCallback(
    async (input: CategoryInput) => {
      const client = requireNeon()
      const current = categories.filter(
        (category) => category.kind === input.kind,
      )
      const sortOrder =
        current.reduce(
          (max, category) => Math.max(max, category.sort_order),
          0,
        ) + 10
      const result = await client
        .from('categories')
        .insert({
          name: input.name.trim(),
          kind: input.kind,
          icon: input.icon,
          color: input.color,
          sort_order: sortOrder,
        })
        .select('*')
        .single()
      const row = normalizeCategory(singleRow(checkResult(result)))
      setCategories((items) => [...items, row])
      return row
    },
    [categories],
  )

  const updateCategory = useCallback(
    async (id: string, input: CategoryInput) => {
      const client = requireNeon()
      const existing = categories.find((category) => category.id === id)
      const result = await client
        .from('categories')
        .update({
          name: input.name.trim(),
          kind: existing?.kind ?? input.kind,
          icon: input.icon,
          color: input.color,
        })
        .eq('id', id)
        .select('*')
        .single()
      const row = normalizeCategory(singleRow(checkResult(result)))
      setCategories((items) =>
        items.map((category) => (category.id === id ? row : category)),
      )
      return row
    },
    [categories],
  )

  const setCategoryArchived = useCallback(
    async (id: string, archived: boolean) => {
      const client = requireNeon()
      const result = await client
        .from('categories')
        .update({ archived })
        .eq('id', id)
        .select('*')
        .single()
      const row = normalizeCategory(singleRow(checkResult(result)))
      setCategories((items) =>
        items.map((category) => (category.id === id ? row : category)),
      )
    },
    [],
  )

  const saveBudget = useCallback(
    async (categoryId: string, monthKey: string, amount: number) => {
      const client = requireNeon()
      const result = await client
        .from('budgets')
        .upsert(
          {
            category_id: categoryId,
            month: monthStartISO(monthKey),
            amount,
          },
          { onConflict: 'category_id,month' },
        )
        .select('*')
        .single()
      const row = normalizeBudget(singleRow(checkResult(result)))
      setBudgets((items) => [
        ...items.filter(
          (budget) =>
            !(budget.category_id === row.category_id && budget.month === row.month),
        ),
        row,
      ])
      return row
    },
    [],
  )

  const deleteBudget = useCallback(async (id: string) => {
    const client = requireNeon()
    const result = await client.from('budgets').delete().eq('id', id)
    checkResult(result)
    setBudgets((items) => items.filter((budget) => budget.id !== id))
  }, [])

  const createInvite = useCallback(
    async (input: InviteInput) => {
      const client = requireNeon()
      if (!currentMember) throw new Error('Немає даних про власника.')
      const result = await client
        .from('invites')
        .insert({
          code: createInviteCode(),
          invited_name: input.invited_name.trim(),
          invited_email: input.invited_email.trim().toLowerCase(),
          created_by: currentMember.user_id,
        })
        .select('*')
        .single()
      const row = normalizeInvite(singleRow(checkResult(result)))
      setInvites((items) => [row, ...items])
      return row
    },
    [currentMember],
  )

  const deleteInvite = useCallback(async (code: string) => {
    const client = requireNeon()
    const result = await client.from('invites').delete().eq('code', code)
    checkResult(result)
    setInvites((items) => items.filter((invite) => invite.code !== code))
  }, [])

  const removeMember = useCallback(async (userId: string) => {
    const client = requireNeon()
    const result = await client.from('members').delete().eq('user_id', userId)
    checkResult(result)
    setMembers((items) => items.filter((member) => member.user_id !== userId))
  }, [])

  const value = useMemo<DataContextValue>(
    () => ({
      loading,
      refreshing,
      hasLoaded,
      error,
      categories,
      transactions,
      budgets,
      members,
      invites,
      refresh,
      clearError,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addCategory,
      updateCategory,
      setCategoryArchived,
      saveBudget,
      deleteBudget,
      createInvite,
      deleteInvite,
      removeMember,
    }),
    [
      loading,
      refreshing,
      hasLoaded,
      error,
      categories,
      transactions,
      budgets,
      members,
      invites,
      refresh,
      clearError,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addCategory,
      updateCategory,
      setCategoryArchived,
      saveBudget,
      deleteBudget,
      createInvite,
      deleteInvite,
      removeMember,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData(): DataContextValue {
  const value = useContext(DataContext)
  if (!value) {
    throw new Error('useData must be used inside DataProvider')
  }
  return value
}
