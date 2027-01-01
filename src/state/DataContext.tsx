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
import { monthStartISO, todayISO } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { createInviteCode } from '../lib/invite'
import { requireNeon } from '../lib/neon'
import { useAuth } from './AuthContext'
import { normalizeCurrency } from '../lib/currency'
import { sortAccountEntries } from '../lib/accounts'
import {
  missingSavingsGoalIds,
  sortSavingsContributions,
} from '../lib/savings'
import type {
  Account,
  AccountAdjustmentInput,
  AccountEntry,
  AccountInput,
  AccountKind,
  AccountTransferInput,
  Budget,
  Category,
  CategoryInput,
  Invite,
  InviteInput,
  Member,
  SavingsContribution,
  SavingsContributionInput,
  SavingsGoal,
  SavingsGoalInput,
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
  savingsGoals: SavingsGoal[]
  savingsContributions: SavingsContribution[]
  accounts: Account[]
  accountEntries: AccountEntry[]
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
  addSavingsGoal: (
    input: SavingsGoalInput,
    initialAmount?: number,
  ) => Promise<SavingsGoal>
  updateSavingsGoal: (id: string, input: SavingsGoalInput) => Promise<SavingsGoal>
  deleteSavingsGoal: (id: string) => Promise<void>
  addSavingsContribution: (
    input: SavingsContributionInput,
  ) => Promise<SavingsContribution>
  deleteSavingsContribution: (id: string) => Promise<void>
  addAccount: (input: AccountInput) => Promise<Account>
  updateAccount: (id: string, input: AccountInput) => Promise<Account>
  deleteAccount: (id: string) => Promise<void>
  addAccountAdjustment: (input: AccountAdjustmentInput) => Promise<AccountEntry>
  deleteAccountEntry: (id: string) => Promise<void>
  addAccountTransfer: (input: AccountTransferInput) => Promise<AccountEntry[]>
  deleteAccountTransfer: (transferId: string) => Promise<void>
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

function normalizeSavingsGoal(row: Record<string, unknown>): SavingsGoal {
  return {
    id: String(row.id),
    name: String(row.name),
    target_amount: numberValue(row.target_amount),
    currency: normalizeCurrency(row.currency),
    target_date: typeof row.target_date === 'string' ? row.target_date : null,
    note: typeof row.note === 'string' ? row.note : null,
    icon: typeof row.icon === 'string' ? row.icon : '🎯',
    color: typeof row.color === 'string' ? row.color : '#FF6A1A',
    created_by: typeof row.created_by === 'string' ? row.created_by : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }
}

function normalizeSavingsContribution(
  row: Record<string, unknown>,
): SavingsContribution {
  return {
    id: String(row.id),
    goal_id: String(row.goal_id),
    type: row.type === 'withdrawal' ? 'withdrawal' : 'deposit',
    amount: numberValue(row.amount),
    occurred_on: String(row.occurred_on),
    note: typeof row.note === 'string' ? row.note : null,
    created_by: typeof row.created_by === 'string' ? row.created_by : null,
    created_at: String(row.created_at),
  }
}

function normalizeAccountKind(value: unknown): AccountKind {
  return value === 'card' || value === 'cash' ? value : 'bank'
}

function normalizeAccount(row: Record<string, unknown>): Account {
  return {
    id: String(row.id),
    name: String(row.name),
    bank: typeof row.bank === 'string' ? row.bank : null,
    kind: normalizeAccountKind(row.kind),
    currency: normalizeCurrency(row.currency),
    opening_balance: numberValue(row.opening_balance),
    created_by: typeof row.created_by === 'string' ? row.created_by : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  }
}

function normalizeAccountEntry(row: Record<string, unknown>): AccountEntry {
  return {
    id: String(row.id),
    account_id: String(row.account_id),
    amount: numberValue(row.amount),
    occurred_on: String(row.occurred_on),
    note: typeof row.note === 'string' ? row.note : null,
    transfer_id:
      typeof row.transfer_id === 'string' ? row.transfer_id : null,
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
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([])
  const [savingsContributions, setSavingsContributions] = useState<
    SavingsContribution[]
  >([])
  const [accounts, setAccounts] = useState<Account[]>([])
  const [accountEntries, setAccountEntries] = useState<AccountEntry[]>([])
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
        savingsGoalResult,
        savingsContributionResult,
        accountResult,
        accountEntryResult,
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
          .from('savings_goals')
          .select('*')
          .order('created_at', { ascending: true }),
        client
          .from('savings_contributions')
          .select('*')
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false }),
        client.from('accounts').select('*').order('created_at', { ascending: true }),
        client
          .from('account_entries')
          .select('*')
          .order('occurred_on', { ascending: false })
          .order('created_at', { ascending: false }),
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
      if (savingsGoalResult.error) throw savingsGoalResult.error
      if (savingsContributionResult.error) throw savingsContributionResult.error
      if (accountResult.error) throw accountResult.error
      if (accountEntryResult.error) throw accountEntryResult.error
      if (memberResult.error) throw memberResult.error
      // RLS hides invites from non-owners; for them this is an empty list.
      if (inviteResult.error) throw inviteResult.error

      let savingsGoals = rows(savingsGoalResult.data).map(normalizeSavingsGoal)
      let savingsContributions = sortSavingsContributions(
        rows(savingsContributionResult.data).map(
          normalizeSavingsContribution,
        ),
      )

      // Contributions always belong to a piggy bank (FK ON DELETE CASCADE).
      // If history arrived without its piggy banks, the goals request was
      // incomplete: retry the savings tables before treating history as deleted.
      if (
        missingSavingsGoalIds(savingsGoals, savingsContributions).length > 0
      ) {
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 350)
        })
        const [goalRetry, contributionRetry] = await Promise.all([
          client
            .from('savings_goals')
            .select('*')
            .order('created_at', { ascending: true }),
          client
            .from('savings_contributions')
            .select('*')
            .order('occurred_on', { ascending: false })
            .order('created_at', { ascending: false }),
        ])
        if (goalRetry.error) throw goalRetry.error
        if (contributionRetry.error) throw contributionRetry.error
        savingsGoals = rows(goalRetry.data).map(normalizeSavingsGoal)
        savingsContributions = sortSavingsContributions(
          rows(contributionRetry.data).map(normalizeSavingsContribution),
        )
        if (
          missingSavingsGoalIds(savingsGoals, savingsContributions).length > 0
        ) {
          throw new Error(
            'Дані скарбничок завантажилися не повністю. Оновіть сторінку.',
          )
        }
      }

      setCategories(rows(categoryResult.data).map(normalizeCategory))
      setTransactions(
        sortTransactions(
          rows(transactionResult.data).map(normalizeTransaction),
        ),
      )
      setBudgets(rows(budgetResult.data).map(normalizeBudget))
      setSavingsGoals(savingsGoals)
      setSavingsContributions(savingsContributions)
      setAccounts(rows(accountResult.data).map(normalizeAccount))
      setAccountEntries(
        sortAccountEntries(
          rows(accountEntryResult.data).map(normalizeAccountEntry),
        ),
      )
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

  const addSavingsGoal = useCallback(
    async (input: SavingsGoalInput, initialAmount = 0) => {
      const client = requireNeon()
      const result = await client
        .from('savings_goals')
        .insert({
          name: input.name.trim(),
          target_amount: input.target_amount,
          currency: input.currency,
          target_date: input.target_date,
          note: input.note.trim() || null,
          icon: input.icon,
          color: input.color,
        })
        .select('*')
        .single()
      const row = normalizeSavingsGoal(singleRow(checkResult(result)))
      const normalizedInitial = Number.isFinite(initialAmount)
        ? Math.max(0, Math.round(initialAmount * 100) / 100)
        : 0
      let initialContribution: SavingsContribution | null = null

      try {
        if (normalizedInitial > 0) {
          const initialResult = await client
            .from('savings_contributions')
            .insert({
              goal_id: row.id,
              type: 'deposit',
              amount: normalizedInitial,
              occurred_on: todayISO(),
              note: 'Початкова сума',
            })
            .select('*')
            .single()
          initialContribution = normalizeSavingsContribution(
            singleRow(checkResult(initialResult)),
          )
        }
      } catch (caught) {
        // Do not leave an empty piggy bank behind if its initial deposit failed.
        await client.from('savings_goals').delete().eq('id', row.id)
        throw caught
      }

      setSavingsGoals((items) => [...items, row])
      if (initialContribution) {
        const created = initialContribution
        setSavingsContributions((items) =>
          sortSavingsContributions([created, ...items]),
        )
      }
      return row
    },
    [],
  )

  const updateSavingsGoal = useCallback(
    async (id: string, input: SavingsGoalInput) => {
      const client = requireNeon()
      const result = await client
        .from('savings_goals')
        .update({
          name: input.name.trim(),
          target_amount: input.target_amount,
          currency: input.currency,
          target_date: input.target_date,
          note: input.note.trim() || null,
          icon: input.icon,
          color: input.color,
        })
        .eq('id', id)
        .select('*')
        .single()
      const row = normalizeSavingsGoal(singleRow(checkResult(result)))
      setSavingsGoals((items) =>
        items.map((goal) => (goal.id === id ? row : goal)),
      )
      return row
    },
    [],
  )

  const deleteSavingsGoal = useCallback(async (id: string) => {
    const client = requireNeon()
    const result = await client.from('savings_goals').delete().eq('id', id)
    checkResult(result)
    setSavingsGoals((items) => items.filter((goal) => goal.id !== id))
    setSavingsContributions((items) =>
      items.filter((contribution) => contribution.goal_id !== id),
    )
  }, [])

  const addSavingsContribution = useCallback(
    async (input: SavingsContributionInput) => {
      const client = requireNeon()
      const result = await client
        .from('savings_contributions')
        .insert({
          goal_id: input.goal_id,
          type: input.type,
          amount: input.amount,
          occurred_on: input.occurred_on,
          note: input.note.trim() || null,
        })
        .select('*')
        .single()
      const row = normalizeSavingsContribution(singleRow(checkResult(result)))
      setSavingsContributions((items) =>
        sortSavingsContributions([row, ...items]),
      )
      return row
    },
    [],
  )

  const deleteSavingsContribution = useCallback(async (id: string) => {
    const client = requireNeon()
    const result = await client
      .from('savings_contributions')
      .delete()
      .eq('id', id)
    checkResult(result)
    setSavingsContributions((items) =>
      items.filter((contribution) => contribution.id !== id),
    )
  }, [])

  const addAccount = useCallback(async (input: AccountInput) => {
    const client = requireNeon()
    const result = await client
      .from('accounts')
      .insert({
        name: input.name.trim(),
        bank: input.bank.trim() || null,
        kind: input.kind,
        currency: input.currency,
        opening_balance: input.opening_balance,
      })
      .select('*')
      .single()
    const row = normalizeAccount(singleRow(checkResult(result)))
    setAccounts((items) => [...items, row])
    return row
  }, [])

  const updateAccount = useCallback(async (id: string, input: AccountInput) => {
    const client = requireNeon()
    const result = await client
      .from('accounts')
      .update({
        name: input.name.trim(),
        bank: input.bank.trim() || null,
        kind: input.kind,
        currency: input.currency,
        opening_balance: input.opening_balance,
      })
      .eq('id', id)
      .select('*')
      .single()
    const row = normalizeAccount(singleRow(checkResult(result)))
    setAccounts((items) =>
      items.map((account) => (account.id === id ? row : account)),
    )
    return row
  }, [])

  const deleteAccount = useCallback(async (id: string) => {
    const client = requireNeon()
    const result = await client.from('accounts').delete().eq('id', id)
    checkResult(result)
    setAccounts((items) => items.filter((account) => account.id !== id))
    setAccountEntries((items) =>
      items.filter((entry) => entry.account_id !== id),
    )
  }, [])

  const addAccountAdjustment = useCallback(
    async (input: AccountAdjustmentInput) => {
      const client = requireNeon()
      const result = await client
        .from('account_entries')
        .insert({
          account_id: input.account_id,
          amount: input.amount,
          occurred_on: input.occurred_on,
          note: input.note.trim() || null,
        })
        .select('*')
        .single()
      const row = normalizeAccountEntry(singleRow(checkResult(result)))
      setAccountEntries((items) => sortAccountEntries([row, ...items]))
      return row
    },
    [],
  )

  const deleteAccountEntry = useCallback(async (id: string) => {
    const client = requireNeon()
    const result = await client
      .from('account_entries')
      .delete()
      .eq('id', id)
    checkResult(result)
    setAccountEntries((items) => items.filter((entry) => entry.id !== id))
  }, [])

  const addAccountTransfer = useCallback(async (input: AccountTransferInput) => {
    if (input.from_account_id === input.to_account_id) {
      throw new Error('Оберіть два різні рахунки.')
    }
    if (!(input.from_amount > 0) || !(input.to_amount > 0)) {
      throw new Error('Суми переказу мають бути більшими за нуль.')
    }
    const client = requireNeon()
    const transferId = globalThis.crypto.randomUUID()
    const note = input.note.trim() || null
    const result = await client
      .from('account_entries')
      .insert([
        {
          account_id: input.from_account_id,
          amount: -Math.abs(input.from_amount),
          occurred_on: input.occurred_on,
          note,
          transfer_id: transferId,
        },
        {
          account_id: input.to_account_id,
          amount: Math.abs(input.to_amount),
          occurred_on: input.occurred_on,
          note,
          transfer_id: transferId,
        },
      ])
      .select('*')
    const inserted = rows(checkResult(result)).map(normalizeAccountEntry)
    setAccountEntries((items) => sortAccountEntries([...inserted, ...items]))
    return inserted
  }, [])

  const deleteAccountTransfer = useCallback(async (transferId: string) => {
    const client = requireNeon()
    const result = await client
      .from('account_entries')
      .delete()
      .eq('transfer_id', transferId)
    checkResult(result)
    setAccountEntries((items) =>
      items.filter((entry) => entry.transfer_id !== transferId),
    )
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
      savingsGoals,
      savingsContributions,
      accounts,
      accountEntries,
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
      addSavingsGoal,
      updateSavingsGoal,
      deleteSavingsGoal,
      addSavingsContribution,
      deleteSavingsContribution,
      addAccount,
      updateAccount,
      deleteAccount,
      addAccountAdjustment,
      deleteAccountEntry,
      addAccountTransfer,
      deleteAccountTransfer,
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
      savingsGoals,
      savingsContributions,
      accounts,
      accountEntries,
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
      addSavingsGoal,
      updateSavingsGoal,
      deleteSavingsGoal,
      addSavingsContribution,
      deleteSavingsContribution,
      addAccount,
      updateAccount,
      deleteAccount,
      addAccountAdjustment,
      deleteAccountEntry,
      addAccountTransfer,
      deleteAccountTransfer,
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
