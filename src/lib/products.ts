import { useEffect, useState } from 'react'
import { CATEGORY_BY_ID } from '../data/categories'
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
}

export function classifyProducts(products: OffProduct[], settings: Settings): ProductResults {
  const out: ProductResults = { flagged: [], clean: [], lessProcessed: [], ultraProcessed: [], unknown: 0 }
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
    const checked: CheckedProduct = { product, matches, processing: processingOf(product) }
    if (matches.length) out.flagged.push(checked)
    else if (product.ingredients) {
      out.clean.push(checked)
      if (checked.processing?.group === 4) out.ultraProcessed.push(checked)
      else if (checked.processing) out.lessProcessed.push(checked)
    } else out.unknown++
  }
  // Least processed first; within a group keep popularity order (stable sort).
  out.lessProcessed.sort((a, b) => (a.processing?.group ?? 3) - (b.processing?.group ?? 3))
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
          results = classifyProducts([...products, ...extra, ...more], settings)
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
  }, [enabled, skip, item.name, item.categoryId, settings.vegan, settings.strictness, priority])

  return skip ? ({ status: 'idle' } as LookupState) : state
}
