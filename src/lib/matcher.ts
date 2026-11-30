import type { Additive } from './types'

/**
 * Normalize label text so different spellings of the same additive compare equal:
 * "FD&C Red No. 40 Lake" → "red 40 lake", "E-171" → "e171", "Titanium Dioxide (Color)" → "titanium dioxide color".
 */
export function normalizeText(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '') // strip accents
      .replace(/fd\s*&\s*c/g, ' ') // FD&C prefix
      .replace(/\b(?:no|nr|number)\.?\s*(?=#?\s*\d)/g, ' ') // "No. 40" → "40" (but keep "no rBST")
      .replace(/#/g, ' ')
      // E-numbers / INS numbers: "E 171", "E-171", "INS 171" → "e171"
      .replace(/\b(?:e|ins)[\s-]?(\d{3,4}[a-z]?)\b/g, 'e$1')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ')
  )
}

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

interface CompiledAdditive {
  additive: Additive
  patterns: { term: string; re: RegExp }[]
  eTag?: string
}

const cache = new WeakMap<Additive[], CompiledAdditive[]>()

function compile(kb: Additive[]): CompiledAdditive[] {
  const hit = cache.get(kb)
  if (hit) return hit
  const compiled = kb.map((additive) => {
    const terms = new Set<string>()
    for (const t of [additive.name, ...additive.aliases]) {
      const n = normalizeText(t)
      // Very short aliases (e.g. "ada") are only safe as whole words, which the regex enforces.
      if (n.length >= 3) terms.add(n)
    }
    if (additive.eNumber) terms.add(normalizeText(additive.eNumber))
    return {
      additive,
      patterns: [...terms].map((term) => ({
        term,
        // Whole-word match; numbers must not run on ("red 40" must not match "red 400").
        re: new RegExp(`(?:^|\\s)${escapeRegex(term)}(?=\\s|$)`),
      })),
      eTag: additive.eNumber ? `en:${additive.eNumber.toLowerCase()}` : undefined,
    }
  })
  cache.set(kb, compiled)
  return compiled
}

/** Phrases that mean the additive is absent, e.g. "unbromated", "no rBST", "free of titanium dioxide". */
function isNegated(normalized: string, term: string): boolean {
  const negations = [
    `no ${term}`,
    `non ${term}`,
    `${term} free`,
    `free of ${term}`,
    `free from ${term}`,
    `without ${term}`,
    `not treated with ${term}`,
  ]
  return negations.some((p) => new RegExp(`(?:^|\\s)${escapeRegex(p)}(?=\\s|$)`).test(normalized))
}

export interface Match {
  additive: Additive
  /** The text that matched (normalized), or the OFF additive tag. */
  via: string
}

/**
 * Find knowledge-base additives in a product's ingredient text and/or Open Food Facts additive tags
 * (e.g. ["en:e129", "en:e330"]).
 */
export function findAdditives(
  kb: Additive[],
  ingredientsText: string | undefined,
  additiveTags: string[] = [],
): Match[] {
  const normalized = ingredientsText ? normalizeText(ingredientsText) : ''
  const tags = new Set(additiveTags.map((t) => t.toLowerCase()))
  const out: Match[] = []
  for (const c of compile(kb)) {
    let via: string | undefined
    for (const p of c.patterns) {
      if (p.re.test(normalized) && !isNegated(normalized, p.term)) {
        via = p.term
        break
      }
    }
    if (!via && c.eTag && tags.has(c.eTag)) via = c.eTag
    if (via) out.push({ additive: c.additive, via })
  }
  return out
}
