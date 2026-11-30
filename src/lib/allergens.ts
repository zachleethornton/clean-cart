import { CATEGORY_BY_ID } from '../data/categories'
import { PROFILE_BY_ID, type ProfileItem } from '../data/allergens'
import { normalizeText } from './matcher'
import type { Settings } from './types'

/** The profile ids the user selected (vegan lives on its own setting for backwards compatibility). */
export function profileIds(settings: Settings): string[] {
  const ids = new Set(settings.avoid ?? [])
  if (settings.vegan) ids.add('vegan')
  return [...ids].filter((id) => PROFILE_BY_ID[id])
}

export function profileItems(settings: Settings): ProfileItem[] {
  return profileIds(settings).map((id) => PROFILE_BY_ID[id])
}

// ---------- product-level matching ----------

export type HitStatus = 'contains' | 'traces' | 'unclear'

export interface ProfileHit {
  item: ProfileItem
  status: HitStatus
  /** What triggered it, e.g. "whey" or "Open Food Facts: may contain nuts". */
  reason: string
}

export interface ProfileCheck {
  /** False when the product has no ingredient list and no allergen data: we can't say anything. */
  known: boolean
  hits: ProfileHit[]
}

export interface ProductAllergenData {
  ingredients?: string
  allergens?: string[]
  traces?: string[]
  labels?: string[]
  analysis?: string[]
}

// Phrases that start a "may contain" / cross-contact statement.
const TRACE_MARKERS =
  /\b(may contain|may also contain|may have contact with|manufactured in a facility|made in a facility|processed in a facility|produced in a facility|packaged in a facility|manufactured on|made on (?:shared )?equipment|processed on|shared equipment|shared facility|traces of|contains traces|produced on)\b/

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const reCache = new Map<string, RegExp>()
function wordRe(term: string) {
  let re = reCache.get(term)
  if (!re) {
    re = new RegExp(`(?:^|\\s)${escapeRegex(term)}(?=\\s|$)`)
    reCache.set(term, re)
  }
  return re
}

/** Split normalized label text into "contains" text and "may contain" text. */
export function splitTraces(normalized: string): { main: string; traces: string } {
  const m = normalized.match(TRACE_MARKERS)
  if (!m || m.index === undefined) return { main: normalized, traces: '' }
  return { main: normalized.slice(0, m.index), traces: normalized.slice(m.index) }
}

/** Remove phrases that look like the allergen but aren't ("peanut butter" for milk, "gluten free" for gluten). */
function stripExcluded(text: string, item: ProfileItem): string {
  let out = ` ${text} `
  const excludes = [...(item.exclude ?? []), ...item.keywords.map((k) => `${k} free`)]
  for (const ex of excludes.map(normalizeText).sort((a, b) => b.length - a.length)) {
    if (!ex) continue
    out = out.split(` ${ex} `).join('  ')
  }
  return out.trim()
}

function firstKeyword(text: string, words: string[] | undefined): string | undefined {
  if (!text || !words) return undefined
  // longest first so the reason reads "whey protein" rather than "whey"
  for (const w of [...words].map(normalizeText).sort((a, b) => b.length - a.length)) {
    if (w && wordRe(w).test(text)) return w
  }
  return undefined
}

const lower = (xs?: string[]) => (xs ?? []).map((x) => x.toLowerCase())

export function checkProduct(product: ProductAllergenData, items: ProfileItem[]): ProfileCheck {
  const allergens = lower(product.allergens)
  const traces = lower(product.traces)
  const labels = lower(product.labels)
  const analysis = lower(product.analysis)
  const known = !!product.ingredients || allergens.length > 0 || analysis.some((a) => a === 'en:vegan' || a === 'en:non-vegan')
  if (!known) return { known, hits: [] }

  const { main, traces: traceText } = splitTraces(product.ingredients ? normalizeText(product.ingredients) : '')
  const hits: ProfileHit[] = []

  for (const item of items) {
    const mainText = stripExcluded(main, item)
    const traceTxt = stripExcluded(traceText, item)
    const add = (status: HitStatus, reason: string) => hits.push({ item, status, reason })

    // Diets that Open Food Facts analyses directly.
    if (item.id === 'vegan' && analysis.includes('en:vegan')) continue
    if (item.id === 'vegetarian' && analysis.includes('en:vegetarian')) continue
    if (item.id === 'gluten' && labels.includes('en:no-gluten')) continue

    const tag = item.offTags?.find((t) => allergens.includes(t))
    const kw = firstKeyword(mainText, item.keywords)
    if (kw) {
      add('contains', kw)
      continue
    }
    if (tag && !item.broadTags) {
      add('contains', `listed allergen: ${tag.replace(/^en:/, '').replace(/-/g, ' ')}`)
      continue
    }
    if (item.id === 'vegan' && analysis.includes('en:non-vegan')) {
      add('contains', 'animal-derived ingredient')
      continue
    }
    if (item.id === 'vegetarian' && analysis.includes('en:non-vegetarian')) {
      add('contains', 'meat or fish ingredient')
      continue
    }
    const broad = item.broadTags?.find((t) => allergens.includes(t))
    if (broad) {
      add('unclear', broad === 'en:nuts' ? 'contains tree nuts (type not listed)' : 'contains gluten (grain not listed)')
      continue
    }
    const traceKw = firstKeyword(traceTxt, item.keywords)
    const traceTag = [...(item.offTags ?? []), ...(item.broadTags ?? [])].find((t) => traces.includes(t))
    if (traceKw || traceTag) {
      add('traces', traceKw ? `may contain ${traceKw}` : `may contain ${traceTag!.replace(/^en:/, '').replace(/-/g, ' ')}`)
      continue
    }
    const unclear = firstKeyword(mainText, item.unclearKeywords)
    if (unclear) add('unclear', unclear)
  }
  return { known, hits }
}

/** Worst status across hits, for sorting and display. */
export function worstStatus(check: ProfileCheck): HitStatus | 'ok' | 'unknown' {
  if (!check.known) return 'unknown'
  if (check.hits.some((h) => h.status === 'contains')) return 'contains'
  if (check.hits.some((h) => h.status === 'traces')) return 'traces'
  if (check.hits.some((h) => h.status === 'unclear')) return 'unclear'
  return 'ok'
}

// ---------- category-level guidance ----------

export interface CategoryProfileNote {
  item: ProfileItem
  likelihood: 'often' | 'sometimes'
  swap: string
}

export function categoryProfileNotes(categoryId: string, settings: Settings): CategoryProfileNote[] {
  const category = CATEGORY_BY_ID[categoryId]
  if (!category || category.nonFood) return []
  const notes: CategoryProfileNote[] = []
  for (const item of profileItems(settings)) {
    const likelihood = item.often.includes(categoryId) ? 'often' : item.sometimes.includes(categoryId) ? 'sometimes' : undefined
    if (!likelihood) continue
    notes.push({ item, likelihood, swap: item.categorySwaps?.[categoryId] ?? item.swap })
  }
  return notes.sort((a, b) => (a.likelihood === b.likelihood ? 0 : a.likelihood === 'often' ? -1 : 1))
}

/** Lucene clauses for Open Food Facts searches that exclude the user's allergens. */
export function profileSearchFilter(settings: Settings): string | undefined {
  const clauses: string[] = []
  for (const item of profileItems(settings)) {
    if (item.id === 'vegan') clauses.push('ingredients_analysis_tags:"en:vegan"')
    else if (item.id === 'vegetarian') clauses.push('ingredients_analysis_tags:"en:vegetarian"')
    for (const t of [...(item.offTags ?? []), ...(item.broadTags ?? [])]) {
      clauses.push(`NOT allergens:"${t}"`, `NOT traces:"${t}"`)
    }
  }
  return clauses.length ? [...new Set(clauses)].join(' AND ') : undefined
}
