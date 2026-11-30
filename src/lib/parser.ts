import { CATEGORIES } from '../data/categories'
import type { ParsedItem } from './types'

// ---------- word helpers ----------

/** Very small English singularizer. Applied to both list words and keywords, so it only has to be consistent. */
export function singular(word: string): string {
  if (word.length <= 3) return word
  if (word.endsWith('ies')) return word.slice(0, -3) + 'y'
  if (word.endsWith('oes')) return word.slice(0, -2)
  if (/(ch|sh|x|ss)es$/.test(word)) return word.slice(0, -2)
  if (word.endsWith('ss') || word.endsWith('us')) return word
  if (word.endsWith('s')) return word.slice(0, -1)
  return word
}

/** Lowercase, keep letters/digits/&/%, singularize each word. */
export function normPhrase(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9&%]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(singular)
    .join(' ')
}

/** Damerau–Levenshtein (optimal string alignment) distance. */
export function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      }
    }
  }
  return d[a.length][b.length]
}

// ---------- keyword index ----------

interface Keyword {
  phrase: string // normalized
  words: number
  categoryId: string
}

const KEYWORDS: Keyword[] = CATEGORIES.flatMap((c) =>
  c.keywords.map((k) => {
    const phrase = normPhrase(k)
    return { phrase, words: phrase.split(' ').length, categoryId: c.id }
  }),
)
const EXACT = new Map(KEYWORDS.map((k) => [k.phrase, k.categoryId]))
const VOCAB = [...new Set(KEYWORDS.flatMap((k) => k.phrase.split(' ')))]

function containsPhrase(haystack: string, needle: string): number {
  // returns the word index where needle starts, or -1
  const h = ` ${haystack} `
  const idx = h.indexOf(` ${needle} `)
  if (idx === -1) return -1
  return h.slice(0, idx).trim() === '' ? 0 : h.slice(0, idx).trim().split(' ').length
}

function matchNormalized(name: string): string | undefined {
  if (!name) return undefined
  const exact = EXACT.get(name)
  if (exact) return exact
  let best: { k: Keyword; end: number } | undefined
  for (const k of KEYWORDS) {
    const pos = containsPhrase(name, k.phrase)
    if (pos === -1) continue
    const end = pos + k.words
    // Prefer the longest keyword; on ties prefer the one nearer the end (English head noun is last:
    // "cheese crackers" → crackers).
    if (!best || k.words > best.k.words || (k.words === best.k.words && end > best.end)) best = { k, end }
  }
  return best?.k.categoryId
}

function fuzzyWord(word: string): string | undefined {
  if (word.length < 4 || /\d/.test(word)) return undefined
  if (VOCAB.includes(word)) return word
  const max = word.length >= 7 ? 2 : 1
  let best: { w: string; d: number } | undefined
  for (const v of VOCAB) {
    if (Math.abs(v.length - word.length) > max) continue
    const d = editDistance(word, v)
    if (d <= max && (!best || d < best.d)) best = { w: v, d }
  }
  return best?.w
}

export function matchCategory(name: string): { categoryId: string; match: ParsedItem['match'] } {
  const n = normPhrase(name)
  const direct = matchNormalized(n)
  if (direct) return { categoryId: direct, match: 'exact' }
  const corrected = n
    .split(' ')
    .map((w) => fuzzyWord(w) ?? w)
    .join(' ')
  if (corrected !== n) {
    const fuzzy = matchNormalized(corrected)
    if (fuzzy) return { categoryId: fuzzy, match: 'fuzzy' }
  }
  return { categoryId: 'other', match: 'none' }
}

// ---------- line cleanup ----------

const BULLET = /^\s*(?:[-–—*•◦▪▫‣⁃·●○■□☐☑✓✔✅➤>]+|\[\s*[xX✓]?\s*\]|\(\s*[xX]?\s*\)|\d{1,2}[.)](?=\s))\s*/
const UNITS =
  'lbs?|pounds?|oz|ounces?|kg|kgs|g|grams?|gal|gallons?|l|liters?|litres?|ml|qt|quarts?|pints?|dozen|doz|bags?|box(?:es)?|cans?|jars?|bottles?|packs?|pk|pkgs?|packages?|cartons?|loaf|loaves|bunch(?:es)?|heads?|cups?|ct|count|containers?|tubs?|blocks?|cases?|rolls? of|boxes of|sticks?'
// Longest alternatives first so "a couple" wins over "a".
const WORD_NUM = 'a couple(?: of)?|couple(?: of)?|a few|half a|several|some|few|twelve|three|seven|eight|four|five|nine|one|two|six|ten|an|a'
const NUM = `(?:\\d+(?:[.,]\\d+)?(?:\\s*\\/\\s*\\d+)?|${WORD_NUM})`
// "2x oat milk", "2 x milk", "x2 milk", "2 lbs chicken", "a bag of chips", "dozen eggs"
const LEADING_QTY = new RegExp(
  `^(?:(?:[x×]\\s*\\d+)|(?:${NUM})(?:\\s*[x×](?=\\s|$))?(?:\\s*(?:${UNITS})\\b)?|(?:${UNITS})\\b)(?:\\s+of\\b)?\\s+`,
  'i',
)
// "eggs x2", "eggs 2x", "eggs - 2", "eggs: 3"
const TRAILING_QTY = /\s*(?:[-:]\s*)?(?:[x×]\s*\d+|\d+\s*[x×]|\d+(?:\s*(?:lbs?|oz|pk|ct|dozen))?)\s*$/i

const HEADER = /^(?:groceries|grocery list|grocery|shopping list|shopping|list|to buy|need|costco|target|trader joe'?s|whole foods|walmart|kroger|aldi)\s*:?\s*$/i

/** Splits "chips + salsa", "milk, eggs; bread", "chips and dip" — but not "mac and cheese" or "m&ms". */
function splitItems(line: string): string[] {
  // "/" splits only between words ("salt/pepper"), never in numbers ("1/2 gallon").
  const hard = line.split(/\s*[+;,]\s*|(?<=[a-z])\s*\/\s*(?=[a-z])/i).filter((s) => s.trim())
  return hard.flatMap((piece) => {
    if (!/\s(?:and|&|n)\s/i.test(piece)) return [piece]
    // If the whole piece contains a known phrase with "and"/"&" (e.g. "mac and cheese", "half and half"), keep it.
    const n = normPhrase(piece)
    if (KEYWORDS.some((k) => /\b(and|&|n)\b/.test(k.phrase) && containsPhrase(n, k.phrase) !== -1)) return [piece]
    const parts = piece.split(/\s+(?:and|&)\s+/i).filter((s) => s.trim())
    // Only split if every part is recognizable on its own; otherwise keep the line whole.
    return parts.length > 1 && parts.every((p) => matchCategory(stripQty(p).name).match !== 'none') ? parts : [piece]
  })
}

function stripQty(text: string): { name: string; qty?: string } {
  let name = text.trim()
  let qty: string | undefined
  const lead = name.match(LEADING_QTY)
  if (lead && lead[0].trim().length < name.length) {
    qty = lead[0].trim().replace(/\s+of$/i, '')
    name = name.slice(lead[0].length)
  }
  const trail = name.match(TRAILING_QTY)
  if (trail && trail.index && trail.index > 0 && !/\d\s*%$/.test(name)) {
    qty = [qty, trail[0].replace(/^[\s:-]+/, '').trim()].filter(Boolean).join(' ')
    name = name.slice(0, trail.index)
  }
  // Normalize "2x"/"x2"/"2 x" → "2"
  if (qty) qty = qty.replace(/^[x×]\s*(\d+)$/i, '$1').replace(/^(\d+)\s*[x×]$/i, '$1')
  return { name: name.trim(), qty }
}

let counter = 0
function makeId() {
  counter += 1
  return `${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export function parseList(text: string): ParsedItem[] {
  const items: ParsedItem[] = []
  for (const rawLine of text.split(/\r?\n/)) {
    let line = rawLine.trim()
    // strip (possibly repeated) bullets, checkboxes, numbering, leading emoji
    for (let i = 0; i < 3; i++) line = line.replace(BULLET, '')
    line = line.replace(/^[^\p{L}\p{N}(]+/u, '').trim()
    if (!line || HEADER.test(line.replace(/[^\p{L}\p{N}'\s:]+/gu, '').trim()) || /^[^\p{L}]*$/u.test(line)) continue
    if (/:\s*$/.test(line) && line.split(/\s+/).length <= 3) continue // section headings like "Costco:"

    // Pull out parenthetical notes: "Cereal (kids?)" → note "kids?"
    const notes: string[] = []
    let qtyFromNote: string | undefined
    line = line
      .replace(/\(([^)]*)\)?/g, (_, inner: string) => {
        const t = inner.trim()
        if (/^\d+\s*[x×]?$|^[x×]\s*\d+$/i.test(t)) qtyFromNote = t.replace(/[x×]/gi, '').trim()
        else if (t) notes.push(t)
        return ' '
      })
      .replace(/\s+/g, ' ')
      .trim()

    for (const piece of splitItems(line)) {
      let { name, qty } = stripQty(piece)
      const pieceNotes = [...notes]
      // "frosting for bday cake" → name "frosting", note "for bday cake"
      const forMatch = name.match(/^(.+?)\s+(for\s+.+)$/i)
      if (forMatch && matchCategory(forMatch[1]).match !== 'none') {
        name = forMatch[1]
        pieceNotes.push(forMatch[2])
      }
      name = name.replace(/[?!.*]+$/g, '').replace(/^[-–—:\s]+/, '').trim()
      if (!name) continue
      const { categoryId, match } = matchCategory(name)
      items.push({
        id: makeId(),
        raw: rawLine.trim(),
        name,
        qty: qty ?? qtyFromNote,
        note: pieceNotes.length ? pieceNotes.join('; ') : undefined,
        categoryId,
        match,
      })
    }
  }
  return items
}
