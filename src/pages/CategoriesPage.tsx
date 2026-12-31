import { useMemo, useState } from 'react'
import {
  Archive,
  Pencil,
  Plus,
  RotateCcw,
  Tags,
} from 'lucide-react'
import { CategoryFormModal } from '../components/CategoryFormModal'
import { CategoryIcon } from '../components/CategoryIcon'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { useToast } from '../components/Toast'
import { errorMessage } from '../lib/errors'
import { useData } from '../state/DataContext'
import type { Category, TxKind } from '../lib/types'

export function CategoriesPage() {
  const {
    categories,
    transactions,
    setCategoryArchived,
  } = useData()
  const { push } = useToast()
  const [addKind, setAddKind] = useState<TxKind>('expense')
  const [addOpen, setAddOpen] = useState(false)
  const [editing, setEditing] = useState<Category | null>(null)

  const openAdd = (kind: TxKind) => {
    setAddKind(kind)
    setAddOpen(true)
  }
  const [busyId, setBusyId] = useState<string | null>(null)

  const usage = useMemo(() => {
    const map = new Map<string, number>()
    for (const transaction of transactions) {
      if (!transaction.category_id) continue
      map.set(
        transaction.category_id,
        (map.get(transaction.category_id) ?? 0) + 1,
      )
    }
    return map
  }, [transactions])

  const activeExpense = categories.filter(
    (category) => !category.archived && category.kind === 'expense',
  )
  const activeIncome = categories.filter(
    (category) => !category.archived && category.kind === 'income',
  )
  const archived = categories.filter((category) => category.archived)

  const toggleArchived = async (category: Category) => {
    setBusyId(category.id)
    try {
      await setCategoryArchived(category.id, !category.archived)
      push(category.archived ? 'Категорію відновлено' : 'Категорію архівовано')
    } catch (caught) {
      push(errorMessage(caught), 'error')
    } finally {
      setBusyId(null)
    }
  }

  const renderCard = (category: Category) => {
    const count = usage.get(category.id) ?? 0
    return (
      <article
        className={`category-card${category.archived ? ' category-card-archived' : ''}`}
        key={category.id}
      >
        <div className="category-card-main">
          <CategoryIcon category={category} size="lg" />
          <div>
            <strong>{category.name}</strong>
            <span>
              {count} {count === 1 ? 'операція' : 'операцій'}
              {category.archived ? ' · в архіві' : ''}
            </span>
          </div>
        </div>
        <div className="category-card-actions">
          {!category.archived && (
            <button
              type="button"
              className="icon-btn"
              onClick={() => setEditing(category)}
              aria-label={`Редагувати категорію ${category.name}`}
              title="Редагувати"
            >
              <Pencil size={16} />
            </button>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={() => void toggleArchived(category)}
            disabled={busyId === category.id}
            aria-label={
              category.archived
                ? `Відновити категорію ${category.name}`
                : `Архівувати категорію ${category.name}`
            }
            title={category.archived ? 'Відновити' : 'Архівувати'}
          >
            {category.archived ? <RotateCcw size={16} /> : <Archive size={16} />}
          </button>
        </div>
      </article>
    )
  }

  return (
    <>
      <PageHeader
        eyebrow="Довідник"
        title="Категорії"
        subtitle="Структура витрат і доходів. Категорії спільні для всіх учасників бюджету."
        actions={
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openAdd('expense')}
          >
            <Plus size={18} />
            Додати категорію
          </button>
        }
      />

      <div className="category-sections">
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Витрати</h2>
              <p>{activeExpense.length} активних категорій</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => openAdd('expense')}
            >
              <Plus size={16} />
              Додати
            </button>
          </div>
          {activeExpense.length === 0 ? (
            <EmptyState
              icon={<Tags size={24} />}
              title="Немає категорій витрат"
              text="Створіть хоча б одну категорію, щоб додавати витрати."
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => openAdd('expense')}
                >
                  <Plus size={17} />
                  Додати категорію
                </button>
              }
            />
          ) : (
            <div className="category-grid">
              {activeExpense.map(renderCard)}
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Доходи</h2>
              <p>{activeIncome.length} активних категорій</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => openAdd('income')}
            >
              <Plus size={16} />
              Додати
            </button>
          </div>
          {activeIncome.length === 0 ? (
            <EmptyState
              icon={<Tags size={24} />}
              title="Немає категорій доходів"
              text="Додайте зарплату, підробіток чи інші надходження."
              action={
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => openAdd('income')}
                >
                  <Plus size={17} />
                  Додати категорію
                </button>
              }
            />
          ) : (
            <div className="category-grid">
              {activeIncome.map(renderCard)}
            </div>
          )}
        </section>

        {archived.length > 0 && (
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Архів</h2>
                <p>
                  Архівні категорії не показуються у виборі для нових
                  операцій, але історія залишається.
                </p>
              </div>
            </div>
            <div className="category-grid">
              {archived.map(renderCard)}
            </div>
          </section>
        )}
      </div>

      <div className="page-note">
        <Archive size={16} aria-hidden="true" />
        <span>
          Щоб прибрати категорію зі списку, архівуйте її. Це не видаляє минулі
          операції.
        </span>
      </div>

      <CategoryFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        initialKind={addKind}
      />
      <CategoryFormModal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        category={editing}
      />
    </>
  )
}
