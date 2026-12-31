import type { Category } from '../lib/types'

export function CategoryIcon({
  category,
  size = 'md',
}: {
  category?: Pick<Category, 'icon' | 'color'> | null
  size?: 'sm' | 'md' | 'lg'
}) {
  return (
    <span
      className={`category-icon category-icon-${size}`}
      style={{
        backgroundColor: `${category?.color ?? '#8D99AE'}26`,
      }}
      aria-hidden="true"
    >
      {category?.icon ?? '📦'}
    </span>
  )
}
