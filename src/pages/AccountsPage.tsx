import { useMemo, useState } from 'react'
import {
  ArrowLeftRight,
  Banknote,
  CreditCard,
  Landmark,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'
import { AccountAdjustmentModal } from '../components/AccountAdjustmentModal'
import { AccountFormModal } from '../components/AccountFormModal'
import { AccountTransferModal } from '../components/AccountTransferModal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { useToast } from '../components/Toast'
import {
  ACCOUNT_KIND_LABELS,
  accountBalances,
  accountCurrencyTotals,
  groupAccountEntries,
  sortAccounts,
} from '../lib/accounts'
import { CURRENCY_META, formatCurrency } from '../lib/currency'
import { formatDay } from '../lib/dates'
import { pluralizeUk } from '../lib/plural'
import { useData } from '../state/DataContext'
import type { Account, AccountKind } from '../lib/types'
import type { AccountMovementGroup } from '../lib/accounts'

function accountKindIcon(kind: AccountKind) {
  if (kind === 'card') return CreditCard
  if (kind === 'cash') return Banknote
  return Landmark
}

export function AccountsPage() {
  const {
    accounts,
    accountEntries,
    deleteAccount,
    deleteAccountEntry,
    deleteAccountTransfer,
  } = useData()
  const { push } = useToast()
  const [formOpen, setFormOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<Account | null>(null)
  const [transferOpen, setTransferOpen] = useState(false)
  const [transferFromId, setTransferFromId] = useState<string | null>(null)
  const [adjustAccountId, setAdjustAccountId] = useState<string | null>(null)
  const [accountToDelete, setAccountToDelete] = useState<Account | null>(null)
  const [movementToDelete, setMovementToDelete] =
    useState<AccountMovementGroup | null>(null)

  const orderedAccounts = useMemo(() => sortAccounts(accounts), [accounts])
  const balances = useMemo(
    () => accountBalances(accounts, accountEntries),
    [accountEntries, accounts],
  )
  const currencyTotals = useMemo(
    () => accountCurrencyTotals(accounts, accountEntries),
    [accountEntries, accounts],
  )
  const history = useMemo(
    () => groupAccountEntries(accountEntries),
    [accountEntries],
  )
  const accountsById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  )
  const entriesByAccount = useMemo(() => {
    const counts = new Map<string, number>()
    for (const entry of accountEntries) {
      counts.set(entry.account_id, (counts.get(entry.account_id) ?? 0) + 1)
    }
    return counts
  }, [accountEntries])

  const adjustAccount = accounts.find((account) => account.id === adjustAccountId)

  const openAccountForm = (account: Account | null) => {
    setEditingAccount(account)
    setFormOpen(true)
  }

  const closeAccountForm = () => {
    setFormOpen(false)
    setEditingAccount(null)
  }

  const openTransfer = (accountId?: string) => {
    if (accounts.length < 2) return
    setTransferFromId(accountId ?? null)
    setTransferOpen(true)
  }

  const closeTransfer = () => {
    setTransferOpen(false)
    setTransferFromId(null)
  }

  const handleDeleteAccount = async () => {
    if (!accountToDelete) return
    await deleteAccount(accountToDelete.id)
    push('Рахунок видалено')
  }

  const handleDeleteMovement = async () => {
    if (!movementToDelete) return
    if (movementToDelete.transferId) {
      await deleteAccountTransfer(movementToDelete.transferId)
      push('Переказ видалено')
    } else {
      const entry = movementToDelete.entries[0]
      if (!entry) return
      await deleteAccountEntry(entry.id)
      push('Коригування видалено')
    }
  }

  const movementMessage = (movement: AccountMovementGroup) => {
    const first = movement.entries[0]
    const account = first ? accountsById.get(first.account_id) : undefined
    if (movement.transferId) {
      const outgoing = movement.entries.find((entry) => entry.amount < 0)
      const incoming = movement.entries.find((entry) => entry.amount > 0)
      const from = outgoing && accountsById.get(outgoing.account_id)
      const to = incoming && accountsById.get(incoming.account_id)
      if (outgoing && incoming) {
        return `Переказ ${formatCurrency(outgoing.amount, from?.currency ?? 'PLN')} → ${formatCurrency(incoming.amount, to?.currency ?? 'PLN')} буде видалено, а залишки обох рахунків перераховано.`
      }
      return 'Переказ буде видалено, а залишок рахунку перераховано.'
    }
    return `Коригування на ${formatCurrency(first?.amount ?? 0, account?.currency ?? 'PLN')} буде видалено, а залишок рахунку перераховано.`
  }

  return (
    <>
      <PageHeader
        eyebrow="Банки й картки"
        title="Рахунки"
        subtitle="Окремий облік залишків на рахунках і картках. Ручні перекази між своїми рахунками не змішуються зі скарбничками."
        actions={
          <>
            {accounts.length >= 2 && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => openTransfer()}
              >
                <ArrowLeftRight size={17} />
                Переказ
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openAccountForm(null)}
            >
              <Plus size={18} />
              Додати рахунок
            </button>
          </>
        }
      />

      {accounts.length === 0 ? (
        <EmptyState
          icon={<Landmark size={26} />}
          title="Ще немає рахунків"
          text="Додайте банківський рахунок, картку або готівку — і вкажіть поточний залишок. Перекази між рахунками створюватимуться тут, окремо від скарбничок."
          action={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openAccountForm(null)}
            >
              <Plus size={18} />
              Додати рахунок
            </button>
          }
        />
      ) : (
        <>
          {currencyTotals.length > 0 && (
            <section
              className="account-totals"
              aria-label="Залишки за валютами"
            >
              {currencyTotals.map((item) => (
                <article className="panel account-total-card" key={item.currency}>
                  <div className="account-total-head">
                    <span className="account-total-code">{item.currency}</span>
                    <span className="account-total-name">
                      {CURRENCY_META[item.currency].name}
                    </span>
                    <span className="badge">
                      {pluralizeUk(
                        item.totalAccounts,
                        'рахунок',
                        'рахунки',
                        'рахунків',
                      )}
                    </span>
                  </div>
                  <strong
                    className={
                      item.balance < 0
                        ? 'account-total-value negative'
                        : 'account-total-value'
                    }
                  >
                    {formatCurrency(item.balance, item.currency)}
                  </strong>
                </article>
              ))}
            </section>
          )}

          <section className="accounts-grid" aria-label="Рахунки">
            {orderedAccounts.map((account) => {
              const Icon = accountKindIcon(account.kind)
              const balance = balances.get(account.id) ?? 0
              const entriesCount = entriesByAccount.get(account.id) ?? 0
              const meta = [account.bank, ACCOUNT_KIND_LABELS[account.kind]]
                .filter(Boolean)
                .join(' · ')
              return (
                <article className="panel account-card" key={account.id}>
                  <div className="account-card-head">
                    <span className="account-card-icon" aria-hidden="true">
                      <Icon size={22} />
                    </span>
                    <div className="account-card-title">
                      <h3>{account.name}</h3>
                      <span>
                        {meta} · <em>{account.currency}</em>
                      </span>
                    </div>
                    <div className="savings-card-tools">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => openAccountForm(account)}
                        aria-label={`Редагувати рахунок ${account.name}`}
                        title="Редагувати"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setAccountToDelete(account)}
                        aria-label={`Видалити рахунок ${account.name}`}
                        title="Видалити"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>

                  <div className="account-card-balance">
                    <span>Залишок</span>
                    <strong className={balance < 0 ? 'negative' : ''}>
                      {formatCurrency(balance, account.currency)}
                    </strong>
                  </div>

                  <p className="form-hint">
                    {entriesCount === 0
                      ? 'Рухів ще немає — доступне редагування валюти.'
                      : `${pluralizeUk(
                          entriesCount,
                          'рух',
                          'рухи',
                          'рухів',
                        )} по рахунку`}
                  </p>

                  <div className="account-card-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openTransfer(account.id)}
                      disabled={accounts.length < 2}
                      title={
                        accounts.length < 2
                          ? 'Додайте ще один рахунок для переказу'
                          : undefined
                      }
                    >
                      <ArrowLeftRight size={15} />
                      Переказ
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setAdjustAccountId(account.id)}
                    >
                      <SlidersHorizontal size={15} />
                      Коригувати
                    </button>
                  </div>
                </article>
              )
            })}
          </section>

          {history.length > 0 && (
            <section className="panel accounts-history" aria-label="Історія рухів">
              <div className="panel-head">
                <h2>Рухи за рахунками</h2>
                <p>Перекази та ручні коригування залишків.</p>
              </div>
              <div className="savings-history-list">
                {history.map((movement) => {
                  const outgoing = movement.entries.find(
                    (entry) => entry.amount < 0,
                  )
                  const incoming = movement.entries.find(
                    (entry) => entry.amount > 0,
                  )
                  const first = movement.entries[0]
                  const firstAccount = first
                    ? accountsById.get(first.account_id)
                    : undefined
                  const fromAccount = outgoing
                    ? accountsById.get(outgoing.account_id)
                    : undefined
                  const toAccount = incoming
                    ? accountsById.get(incoming.account_id)
                    : undefined
                  const isTransfer = Boolean(movement.transferId)
                  const title = isTransfer ? 'Переказ' : 'Коригування'
                  const detail = isTransfer
                    ? `${fromAccount?.name ?? 'Видалений рахунок'} → ${
                        toAccount?.name ?? 'Видалений рахунок'
                      }`
                    : firstAccount?.name ?? 'Видалений рахунок'
                  const entries = isTransfer
                    ? movement.entries
                    : first
                      ? [first]
                      : []
                  return (
                    <div className="savings-history-row account-history-row" key={movement.key}>
                      <span className="account-card-icon account-history-icon" aria-hidden="true">
                        {isTransfer ? (
                          <ArrowLeftRight size={18} />
                        ) : (
                          <SlidersHorizontal size={18} />
                        )}
                      </span>
                      <div className="savings-history-copy">
                        <strong>{title}</strong>
                        <span>
                          {detail} · {formatDay(movement.occurred_on)}
                          {movement.note ? ` · ${movement.note}` : ''}
                        </span>
                      </div>
                      <div className="account-history-amounts">
                        {entries.map((entry) => {
                          const account = accountsById.get(entry.account_id)
                          const amountCurrency = account?.currency ?? 'PLN'
                          return (
                            <strong
                              key={entry.id}
                              className={
                                entry.amount < 0
                                  ? 'money money-expense'
                                  : 'money money-income'
                              }
                            >
                              {formatCurrency(entry.amount, amountCurrency)}
                            </strong>
                          )
                        })}
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setMovementToDelete(movement)}
                        aria-label={`Видалити ${title.toLowerCase()}`}
                        title="Видалити"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </>
      )}

      <AccountFormModal
        open={formOpen}
        onClose={closeAccountForm}
        account={editingAccount}
      />
      <AccountTransferModal
        open={transferOpen}
        onClose={closeTransfer}
        defaultFromId={transferFromId}
      />
      <AccountAdjustmentModal
        open={adjustAccountId !== null}
        onClose={() => setAdjustAccountId(null)}
        account={adjustAccount ?? null}
        entries={accountEntries}
      />

      <ConfirmDialog
        open={accountToDelete !== null}
        title="Видалити рахунок?"
        message={
          accountToDelete
            ? `Рахунок «${accountToDelete.name}» та всі його рухи буде видалено. Залишки інших рахунків не зміняться. Цю дію не можна скасувати.`
            : ''
        }
        confirmLabel="Видалити"
        onConfirm={handleDeleteAccount}
        onClose={() => setAccountToDelete(null)}
      />

      <ConfirmDialog
        open={movementToDelete !== null}
        title={
          movementToDelete?.transferId
            ? 'Видалити переказ?'
            : 'Видалити коригування?'
        }
        message={movementToDelete ? movementMessage(movementToDelete) : ''}
        confirmLabel="Видалити"
        onConfirm={handleDeleteMovement}
        onClose={() => setMovementToDelete(null)}
      />
    </>
  )
}
