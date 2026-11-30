import { useEffect, useState } from 'react'
import { CATEGORY_BY_ID } from '../data/categories'
import { isVisible } from './assess'
import { KB } from './kb'
import { findAdditives, type Match } from './matcher'
import { OfflineError, searchProducts, type OffProduct } from './off'
import type { ParsedItem, Settings } from './types'

export interface CheckedProduct {
  product: OffProduct
  matches: Match[]
}

export interface ProductResults {
  flagged: CheckedProduct[]
  clean: CheckedProduct[]
  /** How many products had no ingredient data and were skipped. */
  unknown: number
}

export function classifyProducts(products: OffProduct[], settings: Settings): ProductResults {
  const out: ProductResults = { flagged: [], clean: [], unknown: 0 }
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
    if (matches.length) out.flagged.push({ product, matches })
    else if (product.ingredients) out.clean.push({ product, matches })
    else out.unknown++
  }
  return out
}

export type LookupState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'done'; results: ProductResults }
  | { status: 'offline' }
  | { status: 'error'; message: string }

/** Fetch and classify products for one list item. Requests are debounced, queued and cached in off.ts. */
export function useProductLookup(item: ParsedItem, settings: Settings, enabled: boolean, priority: boolean) {
  const [state, setState] = useState<LookupState>({ status: 'idle' })
  const category = CATEGORY_BY_ID[item.categoryId]
  const skip = !category || category.noLookup || category.nonFood

  useEffect(() => {
    if (!enabled || skip) return
    let cancelled = false
    // Debounce: if the user is still changing the category, wait before hitting the network.
    const timer = setTimeout(async () => {
      setState({ status: 'loading' })
      try {
        let products = await searchProducts(item.name, { filter: category.offFilter, priority })
        if (products.filter((p) => p.ingredients).length < 4 && category.keywords[0] && category.id !== 'other') {
          // The item's own words found little (e.g. a typo or very specific name); fall back to the category.
          const more = await searchProducts(category.keywords[0], { filter: category.offFilter, priority })
          products = [...products, ...more]
        }
        if (!cancelled) setState({ status: 'done', results: classifyProducts(products, settings) })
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
