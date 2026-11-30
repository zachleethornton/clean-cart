import { useId, useState } from 'react'
import { CATEGORY_BY_ID } from '../data/categories'
import { conflictName } from '../data/allergens'
import { categoryProfileNotes, profileIds, worstStatus, type ProfileCheck } from '../lib/allergens'
import { assessCategory } from '../lib/assess'
import { KB } from '../lib/kb'
import { productUrl } from '../lib/off'
import { NOVA_LABEL } from '../lib/processing'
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
  const processedMode = settings.strictness === 'processed'
  const upfLevel = processedMode && category.processing !== 'rarely' ? category.processing : undefined
  const notes = categoryProfileNotes(category.id, settings)
  const hasProfile = profileIds(settings).length > 0
  const oftenNotes = notes.filter((n) => n.likelihood === 'often')
  const sometimesNotes = notes.filter((n) => n.likelihood === 'sometimes')
  const worthPrefetch = assessment.badge !== 'fine' || upfLevel === 'often' || notes.length > 0
  const lookup = useProductLookup(item, settings, online && (open || (prefetch && worthPrefetch)), open)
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
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge kind={assessment.badge} />
              {oftenNotes.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-often-bg px-2.5 py-1 text-sm font-semibold text-often-ink">
                  <span aria-hidden="true">●</span>
                  Usually has: {oftenNotes.map((n) => conflictName(n.item)).join(', ')}
                </span>
              )}
              {sometimesNotes.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-check-bg px-2.5 py-1 text-sm font-semibold text-check-ink">
                  <span aria-hidden="true">●</span>
                  Can have: {sometimesNotes.map((n) => conflictName(n.item)).join(', ')}
                </span>
              )}
              {upfLevel && (
                <span className="inline-flex items-center gap-1 rounded-full bg-info-bg px-2.5 py-1 text-sm font-semibold text-info-ink">
                  <span aria-hidden="true">⚙︎</span>
                  {upfLevel === 'often' ? 'Often ultra-processed' : 'Sometimes ultra-processed'}
                </span>
              )}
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
          {notes.length > 0 && (
            <div>
              <p className="font-semibold">For your profile:</p>
              <ul className="mt-1 space-y-1.5">
                {notes.map((n) => (
                  <li key={n.item.id} className="rounded-lg border border-line px-3 py-2">
                    <span className="font-medium">{conflictName(n.item)}</span>{' '}
                    <span className={n.likelihood === 'often' ? 'text-often-ink' : 'text-check-ink'}>
                      – {n.likelihood === 'often' ? 'usually in this food' : 'in some products'}.
                    </span>{' '}
                    <span>{n.swap}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p>
            <span className="font-semibold">Cleaner picks: </span>
            {category.cleaner}
          </p>
          {processedMode && category.swap && (
            <p>
              <span className="font-semibold">Less-processed swap: </span>
              {category.swap}
            </p>
          )}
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

          {!category.noLookup && <ProductsSection lookup={lookup} online={online} processedMode={processedMode} hasProfile={hasProfile} />}

          <div className="flex flex-wrap items-center gap-2 text-[15px]">
            <span className="text-muted">Wrong category?</span>
            <CategorySelect value={category.id} onChange={onCategory} label={`Category for ${item.name}`} />
          </div>
        </div>
      )}
    </li>
  )
}

function ProductsSection({
  lookup,
  online,
  processedMode,
  hasProfile,
}: {
  lookup: ReturnType<typeof useProductLookup>
  online: boolean
  processedMode: boolean
  hasProfile: boolean
}) {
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
  const { flagged, clean, lessProcessed, ultraProcessed, unknown, fitsProfile, profileConflicts } = lookup.results
  return (
    <section aria-label="Products from Open Food Facts" className="space-y-3">
      <div>
        <h4 className="font-semibold">Flagged products</h4>
        {flagged.length === 0 ? (
          <p className="text-muted">None of the popular matches contained a flagged additive.</p>
        ) : (
          <ProductList items={flagged.slice(0, 6)} flagged showProcessing={processedMode} showProfile={hasProfile} />
        )}
      </div>
      {hasProfile ? (
        <>
          <div>
            <h4 className="font-semibold">Fits your profile</h4>
            {fitsProfile.length === 0 ? (
              <p className="text-muted">
                No matching products with complete allergen info found. Use the suggestions above and check labels.
              </p>
            ) : (
              <ProductList items={fitsProfile.slice(0, 6)} showProcessing={processedMode} showProfile />
            )}
          </div>
          {profileConflicts.length > 0 && (
            <div>
              <h4 className="font-semibold">Not right for your profile</h4>
              <ProductList items={profileConflicts.slice(0, 5)} showProfile />
            </div>
          )}
          <p className="text-sm text-muted">
            “Fits your profile” means nothing on your list was found in the product’s listed ingredients or allergen
            info. It is not a guarantee: always read the label and “may contain” statement.
          </p>
        </>
      ) : processedMode ? (
        <>
          <div>
            <h4 className="font-semibold">Less-processed picks</h4>
            {lessProcessed.length === 0 ? (
              <p className="text-muted">No less-processed matches found. Use the swap suggestion above.</p>
            ) : (
              <ProductList items={lessProcessed.slice(0, 6)} showProcessing />
            )}
          </div>
          {ultraProcessed.length > 0 && (
            <div>
              <h4 className="font-semibold">No flagged additives, but ultra-processed</h4>
              <ProductList items={ultraProcessed.slice(0, 4)} showProcessing />
            </div>
          )}
          <p className="text-sm text-muted">
            Processing levels use the NOVA system as computed by Open Food Facts, or our estimate from the ingredient
            list when theirs is missing.
          </p>
        </>
      ) : (
        <div>
          <h4 className="font-semibold">Came up clean</h4>
          {clean.length === 0 ? (
            <p className="text-muted">No clean matches found among popular products.</p>
          ) : (
            <ProductList items={clean.slice(0, 6)} />
          )}
        </div>
      )}
      <p className="text-sm text-muted">
        From <ExternalLink href="https://world.openfoodfacts.org">Open Food Facts</ExternalLink>, a crowd-sourced
        database (ODbL license). Recipes change and entries can be out of date{unknown ? `; ${unknown} ${unknown === 1 ? 'product' : 'products'} had no ingredient data` : ''}.
        Always check the label in the store.
      </p>
    </section>
  )
}

function ProductList({
  items,
  flagged = false,
  showProcessing = false,
  showProfile = false,
}: {
  items: CheckedProduct[]
  flagged?: boolean
  showProcessing?: boolean
  showProfile?: boolean
}) {
  return (
    <ul className="mt-1 divide-y divide-line rounded-lg border border-line">
      {items.map(({ product, matches, processing, profile }) => (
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
            <span className="block text-sm text-often-ink">Contains: {matches.map((m) => m.additive.short).join(', ')}</span>
          )}
          {showProfile && <ProfileLine check={profile} />}
          {showProcessing && processing && <ProcessingLine processing={processing} />}
        </li>
      ))}
    </ul>
  )
}

export function ProcessingLine({ processing }: { processing: NonNullable<CheckedProduct['processing']> }) {
  const upf = processing.group === 4
  return (
    <span className={`block text-sm ${upf ? 'text-info-ink' : 'text-fine-ink'}`}>
      {NOVA_LABEL[processing.group]}
      {processing.source === 'estimate' && ' (our estimate)'}
      {upf && processing.markers.length > 0 && <>: {processing.markers.slice(0, 4).join(', ')}</>}
    </span>
  )
}

const HIT_TEXT = { contains: 'Contains', traces: 'May contain', unclear: 'Check' } as const

export function ProfileLine({ check }: { check: ProfileCheck }) {
  const worst = worstStatus(check)
  if (worst === 'unknown') return <span className="block text-sm text-muted">No allergen info – check the label</span>
  if (worst === 'ok') return <span className="block text-sm text-fine-ink">✓ Nothing from your profile listed</span>
  return (
    <span className="block text-sm">
      {check.hits.map((h, i) => (
        <span key={h.item.id}>
          {i > 0 && <span className="text-muted"> · </span>}
          <span className={h.status === 'contains' ? 'text-often-ink' : 'text-check-ink'}>
            {HIT_TEXT[h.status]} {conflictName(h.item).toLowerCase()} ({h.reason})
          </span>
        </span>
      ))}
    </span>
  )
}
