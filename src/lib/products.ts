import { useEffect, useState } from 'react'
import { CATEGORY_BY_ID } from '../data/categories'
import { checkProduct, profileItems, profileSearchFilter, worstStatus, type ProfileCheck } from './allergens'
import { isVisible } from './assess'
import { KB } from './kb'
import { findAdditives, type Match } from './matcher'
import { OfflineError, searchProducts, type OffProduct } from './off'
import { processingOf, type Processing } from './processing'
import type { ParsedItem, Settings } from './types'

export interface CheckedProduct {
  product: OffProduct
  matches: Match[]
  processing?: Processing
  /** Allergen/diet check against the user's profile (empty hits when no profile). */
  profile: ProfileCheck
}

export interface ProductResults {
  /** Contain at least one flagged additive (under the current settings). */
  flagged: CheckedProduct[]
  /** Have ingredient data and no flagged additive. */
  clean: CheckedProduct[]
  /** Subset of `clean` that is not ultra-processed (NOVA 1–3), least processed first. */
  lessProcessed: CheckedProduct[]
  /** Subset of `clean` that is ultra-processed (NOVA 4). */
  ultraProcessed: CheckedProduct[]
  /** How many products had no ingredient data and were skipped. */
  unknown: number
  /** Profile only: no flagged additives and nothing from the profile found (least processed first). */
  fitsProfile: CheckedProduct[]
  /** Profile only: contains, may contain, or might contain something on the profile. */
  profileConflicts: CheckedProduct[]
}

export function classifyProducts(products: OffProduct[], settings: Settings): ProductResults {
  const out: ProductResults = {
    flagged: [],
    clean: [],
    lessProcessed: [],
    ultraProcessed: [],
    unknown: 0,
    fitsProfile: [],
    profileConflicts: [],
  }
  const items = profileItems(settings)
  const seen = new Set<string>()
  for (const product of products) {
    // OFF often has near-duplicate entries; keep the first (most scanned) of each name+brand.
    const key = `${product.name.toLowerCase()}|${product.brands.toLowerCase()}`
    if (seen.has(key)) continue
    seen.add(key)
    if (!product.ingredients && product.additives.length === 0) {
      out.unknown++
      continue
    }
    const matches = findAdditives(KB, product.ingredients, product.additives).filter(
      (m) => m.additive.kind === 'ingredient' && isVisible(m.additive, settings),
    )
    const profile = checkProduct(product, items)
    const checked: CheckedProduct = { product, matches, processing: processingOf(product), profile }
    if (items.length) {
      const worst = worstStatus(profile)
      if (worst === 'contains' || worst === 'traces' || worst === 'unclear') out.profileConflicts.push(checked)
      else if (worst === 'ok' && !matches.length && product.ingredients) out.fitsProfile.push(checked)
    }
    if (matches.length) out.flagged.push(checked)
    else if (product.ingredients) {
      out.clean.push(checked)
      if (checked.processing?.group === 4) out.ultraProcessed.push(checked)
      else if (checked.processing) out.lessProcessed.push(checked)
    } else out.unknown++
  }
  // Least processed first; within a group keep popularity order (stable sort).
  const byProcessing = (a: CheckedProduct, b: CheckedProduct) => (a.processing?.group ?? 3) - (b.processing?.group ?? 3)
  out.lessProcessed.sort(byProcessing)
  if (settings.strictness === 'processed') out.fitsProfile.sort(byProcessing)
  // Definite "contains" first, then "may contain", then "check".
  const rank = { contains: 0, traces: 1, unclear: 2, ok: 3, unknown: 4 }
  out.profileConflicts.sort((a, b) => rank[worstStatus(a.profile)] - rank[worstStatus(b.profile)])
  return out
}

export type LookupState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; results: ProductResults }
  | { status: 'offline' }
  | { status: 'error'; message: string }

const LESS_PROCESSED_FILTER = 'nova_group:[1 TO 3]'

/** Fetch and classify products for one list item. Requests are debounced, queued and cached in off.ts. */
export function useProductLookup(item: ParsedItem, settings: Settings, enabled: boolean, priority: boolean) {
  const [state, setState] = useState<LookupState>({ status: 'idle' })
  const category = CATEGORY_BY_ID[item.categoryId]
  const skip = !category || category.noLookup || category.nonFood
  const processedMode = settings.strictness === 'processed'

  useEffect(() => {
    if (!enabled || skip) return
    let cancelled = false
    // Debounce: if the user is still changing the category, wait before hitting the network.
    const timer = setTimeout(async () => {
      setState({ status: 'loading' })
      try {
        const filter = category.offFilter
        let products = await searchProducts(item.name, { filter, priority })
        const fallbackTerm = category.id !== 'other' ? category.keywords[0] : undefined
        if (products.filter((p) => p.ingredients).length < 4 && fallbackTerm) {
          // The item's own words found little (e.g. a typo or very specific name); fall back to the category.
          products = [...products, ...(await searchProducts(fallbackTerm, { filter, priority }))]
        }
        let results = classifyProducts(products, settings)
        if (processedMode && results.lessProcessed.length < 3) {
          // Popular products are often ultra-processed; ask specifically for less-processed ones.
          const lessFilter = [filter, LESS_PROCESSED_FILTER].filter(Boolean).join(' AND ')
          const extra = await searchProducts(item.name, { filter: lessFilter, priority })
          const more =
            extra.length < 3 && fallbackTerm ? await searchProducts(fallbackTerm, { filter: lessFilter, priority }) : []
          products = [...products, ...extra, ...more]
          results = classifyProducts(products, settings)
        }
        const profileFilter = profileSearchFilter(settings)
        if (profileFilter && results.fitsProfile.length < 3) {
          // Ask Open Food Facts for products without the user's allergens, then double-check them ourselves.
          const fitFilter = [filter, profileFilter, processedMode ? LESS_PROCESSED_FILTER : undefined]
            .filter(Boolean)
            .join(' AND ')
          const fits = await searchProducts(item.name, { filter: fitFilter, priority })
          const more = fits.length < 3 && fallbackTerm ? await searchProducts(fallbackTerm, { filter: fitFilter, priority }) : []
          products = [...products, ...fits, ...more]
          results = classifyProducts(products, settings)
        }
        if (!cancelled) setState({ status: 'done', results })
      } catch (e) {
        if (cancelled) return
        if (e instanceof OfflineError) setState({ status: 'offline' })
        else setState({ status: 'error', message: e instanceof Error ? e.message : 'Lookup failed' })
      }
    }, 400)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
    // settings object identity changes on every toggle; depend on its fields.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, skip, item.name, item.categoryId, settings.vegan, settings.strictness, (settings.avoid ?? []).join(), priority])

  return skip ? ({ status: 'idle' } as LookupState) : state
}
