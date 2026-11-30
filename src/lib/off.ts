/**
 * Open Food Facts client.
 * Docs: https://openfoodfacts.github.io/openfoodfacts-server/api/
 * Etiquette: identify the app, cache, and stay under the rate limits
 * (search: 10 requests/min; product: 100 requests/min).
 */
import { readJSON, writeJSON } from './storage'

const BASE = 'https://world.openfoodfacts.org'
const APP_NAME = 'CleanCart'
const APP_VERSION = '1.0'
const USER_AGENT = `${APP_NAME}/${APP_VERSION} (personal grocery helper PWA; static site, no server)`

const FIELDS = [
  'code',
  'product_name',
  'product_name_en',
  'brands',
  'ingredients_text',
  'ingredients_text_en',
  'additives_tags',
  'image_front_small_url',
  'nova_group',
  'allergens_tags',
  'traces_tags',
  'labels_tags',
  'ingredients_analysis_tags',
].join(',')
// Search-a-licious uses slightly different field names.
const SEARCH_FIELDS = 'code,product_name,product_name_en,brands,ingredients_text,ingredients_text_en,additives,nova_group,allergens,traces,labels,ingredients_analysis_tags'

export interface OffProduct {
  code: string
  name: string
  brands: string
  ingredients?: string
  additives: string[]
  image?: string
  /** NOVA processing group computed by Open Food Facts (1–4), when available. */
  nova?: number
  /** Allergen tags (e.g. "en:milk"), "may contain" tags, label tags, and vegan/vegetarian analysis tags. */
  allergens?: string[]
  traces?: string[]
  labels?: string[]
  analysis?: string[]
}

const CACHE_KEY = 'off-cache-v1'
const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000
const CACHE_MAX_ENTRIES = 80

interface CacheEntry {
  t: number
  data: OffProduct[]
}

function cacheGet(url: string): OffProduct[] | undefined {
  const cache = readJSON<Record<string, CacheEntry>>(CACHE_KEY, {})
  const hit = cache[url]
  if (hit && Date.now() - hit.t < CACHE_TTL_MS) return hit.data
  return undefined
}

function cachePut(url: string, data: OffProduct[]) {
  const cache = readJSON<Record<string, CacheEntry>>(CACHE_KEY, {})
  cache[url] = { t: Date.now(), data }
  const keys = Object.keys(cache)
  if (keys.length > CACHE_MAX_ENTRIES) {
    keys
      .sort((a, b) => cache[a].t - cache[b].t)
      .slice(0, keys.length - CACHE_MAX_ENTRIES)
      .forEach((k) => delete cache[k])
  }
  writeJSON(CACHE_KEY, cache)
}

// ---------- rate-limited queue ----------

type Job = { url: string; minGapMs: number; resolve: (v: unknown) => void; reject: (e: unknown) => void }
const queue: Job[] = []
const inflight = new Map<string, Promise<unknown>>()
let running = false
let lastSearchAt = 0
let lastProductAt = 0

async function pump() {
  if (running) return
  running = true
  while (queue.length) {
    const job = queue.shift()!
    const isSearch = job.url.startsWith(SEARCH_BASE)
    const last = isSearch ? lastSearchAt : lastProductAt
    const wait = Math.max(0, last + job.minGapMs - Date.now())
    if (wait) await new Promise((r) => setTimeout(r, wait))
    if (isSearch) lastSearchAt = Date.now()
    else lastProductAt = Date.now()
    try {
      job.resolve(await fetchJSON(job.url))
    } catch (e) {
      job.reject(e)
    }
  }
  running = false
}

function enqueue<T>(url: string, minGapMs: number, priority = false): Promise<T> {
  const existing = inflight.get(url)
  if (existing) return existing as Promise<T>
  const p = new Promise<unknown>((resolve, reject) => {
    const job = { url, minGapMs, resolve, reject }
    if (priority) queue.unshift(job)
    else queue.push(job)
    void pump()
  }).finally(() => inflight.delete(url))
  inflight.set(url, p)
  return p as Promise<T>
}

export class OfflineError extends Error {}

async function fetchJSON(url: string): Promise<unknown> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new OfflineError('offline')
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 15000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      // Browsers may drop this header (Chrome/Safari don't let pages set it); the app_name query
      // parameter identifies us either way. OFF's CORS policy explicitly allows User-Agent.
      headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    })
    if (!res.ok) throw new Error(`Open Food Facts returned ${res.status}`)
    const type = res.headers.get('content-type') || ''
    if (!type.includes('json')) throw new Error('Open Food Facts is temporarily unavailable')
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

// ---------- public API ----------

interface RawProduct {
  code?: string
  product_name?: string
  product_name_en?: string
  brands?: string | string[]
  ingredients_text?: string
  ingredients_text_en?: string
  additives_tags?: string[]
  additives?: string[]
  image_front_small_url?: string
  nova_group?: number | string
  allergens_tags?: string[]
  allergens?: string[]
  traces_tags?: string[]
  traces?: string[]
  labels_tags?: string[]
  labels?: string[]
  ingredients_analysis_tags?: string[]
}

function cleanBrand(b: string | string[] | undefined): string {
  const first = Array.isArray(b) ? b[0] : (b || '').split(',')[0]
  return (first || '').replace(/^[a-z]{2}:/, '').replace(/-/g, ' ').trim()
}

function toProduct(p: RawProduct): OffProduct | undefined {
  const name = (p.product_name_en || p.product_name || '').trim()
  if (!p.code || !name) return undefined
  return {
    code: p.code,
    name,
    brands: cleanBrand(p.brands),
    ingredients: (p.ingredients_text_en || p.ingredients_text || '').trim() || undefined,
    additives: p.additives_tags ?? p.additives ?? [],
    image: p.image_front_small_url,
    nova: p.nova_group ? Number(p.nova_group) || undefined : undefined,
    allergens: p.allergens_tags ?? p.allergens,
    traces: p.traces_tags ?? p.traces,
    labels: p.labels_tags ?? p.labels,
    analysis: p.ingredients_analysis_tags,
  }
}

function withAppParams(params: URLSearchParams) {
  params.set('app_name', APP_NAME)
  params.set('app_version', APP_VERSION)
  return params
}

const SEARCH_BASE = 'https://search.openfoodfacts.org/search'

function luceneQuote(s: string) {
  return '"' + s.replace(/["\\:()]/g, ' ').trim() + '"'
}

/**
 * Popular US products whose name or brand matches `term` (e.g. "tortilla chips", "Doritos"),
 * optionally narrowed by an extra Lucene clause. Uses Open Food Facts' Search-a-licious service,
 * which supports full-text product-name search (the classic /api/v2/search only filters by tag).
 * Cached for a week.
 */
export async function searchProducts(
  term: string,
  opts: { filter?: string; priority?: boolean } = {},
): Promise<OffProduct[]> {
  const t = luceneQuote(term.toLowerCase())
  const clauses = [`(product_name:${t} OR brands:${t})`, 'countries:"en:united-states"']
  if (opts.filter) clauses.push(opts.filter)
  // Search-a-licious rejects unknown parameters (app_name), so we identify via User-Agent only.
  const params = new URLSearchParams({
    q: clauses.join(' AND '),
    fields: SEARCH_FIELDS,
    page_size: '40',
    sort_by: '-unique_scans_n',
  })
  const url = `${SEARCH_BASE}?${params}`
  const cached = cacheGet(url)
  if (cached) return cached
  // Be gentle: at most one search every 2 seconds.
  const json = await enqueue<{ hits?: RawProduct[] }>(url, 2000, opts.priority)
  const products = (json.hits ?? []).map(toProduct).filter((p): p is OffProduct => !!p)
  cachePut(url, products)
  return products
}

/** One product by barcode. */
export async function getProduct(code: string): Promise<OffProduct | undefined> {
  const clean = code.replace(/\D/g, '')
  const url = `${BASE}/api/v2/product/${clean}?${withAppParams(new URLSearchParams({ fields: FIELDS }))}`
  const cached = cacheGet(url)
  if (cached) return cached[0]
  const json = await enqueue<{ status?: number; product?: RawProduct }>(url, 700, true)
  const p = json.status === 1 && json.product ? toProduct({ ...json.product, code: json.product.code || clean }) : undefined
  cachePut(url, p ? [p] : [])
  return p
}

export function productUrl(code: string) {
  return `${BASE}/product/${code}`
}
