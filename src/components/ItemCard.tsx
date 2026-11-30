import { useId, useState } from 'react'
import { CATEGORY_BY_ID } from '../data/categories'
import { assessCategory } from '../lib/assess'
import { KB } from '../lib/kb'
import { productUrl } from '../lib/off'
import { useProductLookup, type CheckedProduct } from '../lib/products'
import type { ParsedItem, Settings } from '../lib/types'
import { AdditiveDetail } from './AdditiveDetail'
import { Badge, CategorySelect, ExternalLink } from './ui'

export function ItemCard({
  item,
  settings,
  online,
  prefetch,
  onToggle,
  onCategory,
}: {
  item: ParsedItem
  settings: Settings
  online: boolean
  prefetch: boolean
  onToggle: () => void
  onCategory: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const category = CATEGORY_BY_ID[item.categoryId] ?? CATEGORY_BY_ID.other
  const assessment = assessCategory(category.id, KB, settings)
  const label = assessment.additives.filter((x) => x.additive.kind === 'ingredient')
  const farm = assessment.additives.filter((x) => x.additive.kind === 'farm_practice')
  const lookup = useProductLookup(item, settings, online && (open || (prefetch && assessment.badge !== 'fine')), open)
  const detailsId = useId()
  const checkboxId = useId()

  return (
    <li
      className={`rounded-2xl border border-line bg-card transition ${item.checked ? 'opacity-60' : ''}`}
      aria-label={item.name}
    >
      <div className="flex items-start gap-3 p-4 pb-3">
        <input
          id={checkboxId}
          type="checkbox"
          checked={!!item.checked}
          onChange={onToggle}
          className="mt-0.5 size-7 shrink-0 accent-[var(--color-brand)]"
          aria-label={`Got ${item.name}`}
        />
        <div className="min-w-0 flex-1">
          <label htmlFor={checkboxId} className={`block text-lg font-semibold leading-snug ${item.checked ? 'line-through' : ''}`}>
            {item.name}
            {item.qty && <span className="font-normal text-muted"> · {item.qty}</span>}
          </label>
          <p className="text-sm text-muted">
            {category.label}
            {item.note && <> · “{item.note}”</>}
          </p>
          {!category.nonFood && (
            <div className="mt-2">
              <Badge kind={assessment.badge} />
            </div>
          )}
        </div>
      </div>

      {!category.nonFood && (
        <div className="space-y-3 px-4 pb-3 text-[16px]">
          {label.length > 0 && (
            <div>
              <p className="font-semibold">Watch for on the label:</p>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {label.map(({ additive, prevalence }) => (
                  <li
                    key={additive.id}
                    className="rounded-lg border border-line px-2 py-1 text-[15px]"
                    title={prevalence === 'common' ? 'Common in this food' : 'Shows up sometimes'}
                  >
                    {additive.short}
                    {additive.eNumber && <span className="text-muted"> ({additive.eNumber})</span>}
                    {prevalence === 'common' && <span className="sr-only"> – common in this food</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {farm.length > 0 && (
            <div>
              <p className="font-semibold">Not on the ingredient list – check package claims:</p>
              <ul className="mt-1 list-disc pl-5">
                {farm.map(({ additive }) => (
                  <li key={additive.id}>
                    <span className="font-medium">{additive.short}:</span> {additive.shopperTip}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p>
            <span className="font-semibold">Cleaner picks: </span>
            {category.cleaner}
          </p>
        </div>
      )}

      {!category.nonFood && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={detailsId}
          onClick={() => setOpen((o) => !o)}
          className="flex min-h-12 w-full items-center justify-between border-t border-line px-4 text-left font-medium text-brand"
        >
          {open ? 'Hide details' : assessment.additives.length ? 'Why, sources & products' : 'Products & details'}
          <span aria-hidden="true">{open ? '▴' : '▾'}</span>
        </button>
      )}

      {open && (
        <div id={detailsId} className="space-y-4 border-t border-line p-4">
          {assessment.additives.length > 0 && (
            <section aria-label="Additive explanations" className="space-y-2">
              {assessment.additives.map(({ additive }) => (
                <AdditiveDetail key={additive.id} additive={additive} settings={settings} />
              ))}
            </section>
          )}

          {!category.noLookup && <ProductsSection lookup={lookup} online={online} />}

          <div className="flex flex-wrap items-center gap-2 text-[15px]">
            <span className="text-muted">Wrong category?</span>
            <CategorySelect value={category.id} onChange={onCategory} label={`Category for ${item.name}`} />
          </div>
        </div>
      )}
    </li>
  )
}

function ProductsSection({ lookup, online }: { lookup: ReturnType<typeof useProductLookup>; online: boolean }) {
  if (!online || lookup.status === 'offline')
    return (
      <p className="rounded-lg bg-info-bg px-3 py-2 text-info-ink">
        You’re offline, so product lookups are paused. The label guidance above still applies.
      </p>
    )
  if (lookup.status === 'idle' || lookup.status === 'loading')
    return (
      <p role="status" className="text-muted">
        Looking up products on Open Food Facts…
      </p>
    )
  if (lookup.status === 'error')
    return (
      <p className="rounded-lg bg-info-bg px-3 py-2 text-info-ink">
        Couldn’t reach Open Food Facts right now ({lookup.message}). The label guidance above still applies.
      </p>
    )
  const { flagged, clean, unknown } = lookup.results
  return (
    <section aria-label="Products from Open Food Facts" className="space-y-3">
      <div>
        <h4 className="font-semibold">Flagged products</h4>
        {flagged.length === 0 ? (
          <p className="text-muted">None of the popular matches contained a flagged additive.</p>
        ) : (
          <ProductList items={flagged.slice(0, 6)} flagged />
        )}
      </div>
      <div>
        <h4 className="font-semibold">Came up clean</h4>
        {clean.length === 0 ? (
          <p className="text-muted">No clean matches found among popular products.</p>
        ) : (
          <ProductList items={clean.slice(0, 6)} />
        )}
      </div>
      <p className="text-sm text-muted">
        From <ExternalLink href="https://world.openfoodfacts.org">Open Food Facts</ExternalLink>, a crowd-sourced
        database (ODbL license). Recipes change and entries can be out of date{unknown ? `; ${unknown} ${unknown === 1 ? 'product' : 'products'} had no ingredient data` : ''}.
        Always check the label in the store.
      </p>
    </section>
  )
}

function ProductList({ items, flagged = false }: { items: CheckedProduct[]; flagged?: boolean }) {
  return (
    <ul className="mt-1 divide-y divide-line rounded-lg border border-line">
      {items.map(({ product, matches }) => (
        <li key={product.code} className="px-3 py-2">
          <a
            href={productUrl(product.code)}
            target="_blank"
            rel="noopener noreferrer"
            className="block min-h-6 font-medium text-ink underline decoration-line underline-offset-2"
          >
            {product.name}
            {product.brands && <span className="font-normal text-muted"> – {product.brands}</span>}
            <span className="sr-only"> (opens Open Food Facts)</span>
          </a>
          {flagged && (
            <span className="text-sm text-often-ink">Contains: {matches.map((m) => m.additive.short).join(', ')}</span>
          )}
        </li>
      ))}
    </ul>
  )
}
