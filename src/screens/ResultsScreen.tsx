import { CATEGORY_BY_ID, SECTIONS } from '../data/categories'
import { ItemCard } from '../components/ItemCard'
import { Button, CategorySelect } from '../components/ui'
import type { SavedList, Settings } from '../lib/types'
import { profileItems } from '../lib/allergens'

export function ResultsScreen({
  list,
  settings,
  online,
  onUpdate,
  onEdit,
  onNew,
}: {
  list: SavedList
  settings: Settings
  online: boolean
  onUpdate: (list: SavedList) => void
  onEdit: () => void
  onNew: () => void
}) {
  const items = list.items
  const done = items.filter((i) => i.checked).length
  const needsReview = items.some((i) => i.match !== 'exact')

  const updateItem = (id: string, patch: Partial<(typeof items)[number]>) =>
    onUpdate({ ...list, items: items.map((i) => (i.id === id ? { ...i, ...patch } : i)), updatedAt: Date.now() })

  const grouped = SECTIONS.map((section) => ({
    section,
    items: items.filter((i) => (CATEGORY_BY_ID[i.categoryId] ?? CATEGORY_BY_ID.other).section === section),
  })).filter((g) => g.items.length)

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold leading-tight break-words">{list.name}</h1>
          <p className="text-muted" aria-live="polite">
            {done} of {items.length} in the cart
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button onClick={onEdit} aria-label="Edit list text">
            Edit
          </Button>
          <Button onClick={onNew} aria-label="Start a new list">
            New
          </Button>
        </div>
      </header>

      {profileItems(settings).length > 0 && (
        <p className="text-[15px] text-muted">
          Checking for your profile: {profileItems(settings).map((p) => p.label).join(', ')} · change in Settings
        </p>
      )}

      {!online && (
        <p className="rounded-xl bg-info-bg px-4 py-3 text-info-ink">
          You’re offline. Ingredient guidance works fully; product lookups resume when you’re back online.
        </p>
      )}

      <details open={needsReview} className="rounded-2xl border border-line bg-card">
        <summary className="flex min-h-12 items-center justify-between px-4 font-semibold">
          <span>
            How we read your list
            {needsReview && <span className="ml-2 font-normal text-check-ink">· please check</span>}
          </span>
          <span aria-hidden="true" className="text-muted">▾</span>
        </summary>
        <ul className="divide-y divide-line border-t border-line">
          {items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
              <div className="min-w-0">
                <span className="block text-sm text-muted break-words">“{item.raw}”</span>
                <span className="font-medium">
                  {item.name}
                  {item.qty && <span className="font-normal text-muted"> · {item.qty}</span>}
                </span>
                {item.match === 'fuzzy' && <span className="ml-1 text-sm text-check-ink">(guessed)</span>}
                {item.match === 'none' && <span className="ml-1 text-sm text-check-ink">(not recognized)</span>}
              </div>
              <CategorySelect
                value={item.categoryId}
                label={`Category for ${item.name}`}
                onChange={(id) => updateItem(item.id, { categoryId: id, match: 'exact' })}
              />
            </li>
          ))}
        </ul>
      </details>

      {grouped.map((g) => (
        <section key={g.section} aria-labelledby={`sec-${g.section}`}>
          <h2 id={`sec-${g.section}`} className="mb-2 text-sm font-bold tracking-wide text-muted uppercase">
            {g.section}
          </h2>
          <ul className="space-y-3">
            {g.items.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                settings={settings}
                online={online}
                prefetch
                onToggle={() => updateItem(item.id, { checked: !item.checked })}
                onCategory={(id) => updateItem(item.id, { categoryId: id, match: 'exact' })}
              />
            ))}
          </ul>
        </section>
      ))}

      <p className="pb-4 text-center text-sm text-muted">
        Informational only, not medical advice. The label in the store is the final word.
      </p>
    </div>
  )
}
