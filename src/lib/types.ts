export type TxKind = 'expense' | 'income'
export type MemberRole = 'owner' | 'member'

export interface Member {
  user_id: string
  email: string | null
  display_name: string
  role: MemberRole
  created_at: string
}

export interface Invite {
  code: string
  invited_name: string
  invited_email: string
  expires_at: string
  used_at: string | null
  used_by: string | null
  created_by: string
  created_at: string
}

export interface InviteInfo {
  invited_name: string
  invited_email: string
  expires_at: string
  used_at: string | null
}

export interface Category {
  id: string
  name: string
  kind: TxKind
  icon: string
  color: string
  sort_order: number
  archived: boolean
  created_at: string
}

export interface Transaction {
  id: string
  type: TxKind
  amount: number
  category_id: string | null
  occurred_on: string
  note: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface Budget {
  id: string
  category_id: string
  month: string
  amount: number
  created_by: string | null
  created_at: string
}

export type SavingsFlow = 'deposit' | 'withdrawal'
export type CurrencyCode = 'PLN' | 'EUR' | 'USD' | 'UAH'

export interface SavingsGoal {
  id: string
  name: string
  target_amount: number
  currency: CurrencyCode
  target_date: string | null
  note: string | null
  icon: string
  color: string
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface SavingsGoalInput {
  name: string
  target_amount: number
  currency: CurrencyCode
  target_date: string | null
  note: string
  icon: string
  color: string
}

export interface SavingsContribution {
  id: string
  goal_id: string
  type: SavingsFlow
  amount: number
  occurred_on: string
  note: string | null
  created_by: string | null
  created_at: string
}

export interface SavingsContributionInput {
  goal_id: string
  type: SavingsFlow
  amount: number
  occurred_on: string
  note: string
}

export type AccountKind = 'bank' | 'card' | 'cash'

export interface Account {
  id: string
  name: string
  bank: string | null
  kind: AccountKind
  currency: CurrencyCode
  opening_balance: number
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface AccountInput {
  name: string
  bank: string
  kind: AccountKind
  currency: CurrencyCode
  opening_balance: number
}

export interface AccountEntry {
  id: string
  account_id: string
  amount: number
  occurred_on: string
  note: string | null
  transfer_id: string | null
  created_by: string | null
  created_at: string
}

export interface AccountAdjustmentInput {
  account_id: string
  amount: number
  occurred_on: string
  note: string
}

export interface AccountTransferInput {
  from_account_id: string
  to_account_id: string
  from_amount: number
  to_amount: number
  occurred_on: string
  note: string
}

export interface TransactionInput {
  type: TxKind
  amount: number
  category_id: string
  occurred_on: string
  note: string
}

export interface CategoryInput {
  name: string
  kind: TxKind
  icon: string
  color: string
}

export interface InviteInput {
  invited_name: string
  invited_email: string
}
