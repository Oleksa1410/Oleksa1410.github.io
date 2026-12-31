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
export type CurrencyCode = 'UAH' | 'USD' | 'EUR' | 'PLN'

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
