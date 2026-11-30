/**
 * Processing level using the NOVA classification (Monteiro et al.), the system used in most
 * ultra-processed food research and by Open Food Facts:
 *   1 = unprocessed or minimally processed   2 = processed culinary ingredient (oil, sugar, salt…)
 *   3 = processed food                       4 = ultra-processed food
 *
 * We prefer the NOVA group Open Food Facts has computed for a product. When it's missing we
 * estimate it from the ingredient list by looking for NOVA's "ultra-processing markers":
 * industrial ingredients rarely used in home cooking, and "cosmetic" additives
 * (flavors, colors, emulsifiers, sweeteners, thickeners, flavor enhancers…).
 */
import { normalizeText } from './matcher'

export type Nova = 1 | 2 | 3 | 4

export const NOVA_LABEL: Record<Nova, string> = {
  1: 'Minimally processed',
  2: 'Culinary ingredient',
  3: 'Processed',
  4: 'Ultra-processed',
}

export interface Processing {
  group: Nova
  source: 'off' | 'estimate'
  /** Readable reasons, e.g. ["natural flavors", "mono and diglycerides"]. */
  markers: string[]
}

/** Ingredient-text markers (normalized with normalizeText), grouped only for readability. */
const TEXT_MARKERS: string[] = [
  // industrial sugars & starches
  'high fructose corn syrup', 'glucose fructose syrup', 'invert sugar', 'maltodextrin', 'dextrose',
  'corn syrup solids', 'polydextrose', 'modified food starch', 'modified corn starch', 'modified starch',
  'modified tapioca starch',
  // industrial proteins & fats
  'hydrolyzed', 'hydrolysed', 'protein isolate', 'milk protein concentrate', 'caseinate', 'textured vegetable protein',
  'textured wheat protein', 'mechanically separated', 'hydrogenated', 'interesterified',
  // flavors & flavor enhancers
  'natural flavor', 'natural flavors', 'artificial flavor', 'artificial flavors', 'natural flavour', 'natural flavours',
  'artificial flavour', 'flavoring', 'flavorings', 'flavouring', 'natural flavoring', 'artificial flavoring',
  'monosodium glutamate', 'disodium inosinate', 'disodium guanylate', 'yeast extract',
  // colors
  'artificial color', 'artificial colors', 'caramel color', 'color added', 'artificial colour',
  'red 40', 'red 3', 'yellow 5', 'yellow 6', 'blue 1', 'blue 2', 'green 3', 'titanium dioxide',
  // emulsifiers
  'mono and diglycerides', 'monoglycerides', 'diglycerides', 'polysorbate', 'sodium stearoyl lactylate',
  'calcium stearoyl lactylate', 'datem', 'polyglycerol esters', 'sorbitan monostearate',
  // non-sugar sweeteners & sugar alcohols
  'sucralose', 'aspartame', 'acesulfame', 'acesulfame potassium', 'saccharin', 'neotame', 'advantame',
  'rebaudioside', 'steviol glycosides', 'stevia leaf extract', 'monk fruit extract', 'erythritol', 'sorbitol',
  'maltitol', 'xylitol',
  // thickeners & gums
  'carrageenan', 'xanthan gum', 'guar gum', 'cellulose gum', 'carboxymethylcellulose', 'gellan gum',
  'locust bean gum', 'carob bean gum',
]

/** Open Food Facts additive tags that count as cosmetic additives. */
const TAG_MARKERS: Record<string, string> = {
  // synthetic & caramel colors
  ...Object.fromEntries(
    ['e102', 'e104', 'e110', 'e122', 'e124', 'e127', 'e129', 'e131', 'e132', 'e133', 'e141', 'e142', 'e143',
      'e150a', 'e150b', 'e150c', 'e150d', 'e151', 'e155', 'e171', 'e172'].map((e) => [e, 'added color']),
  ),
  // thickeners, emulsifiers
  e407: 'carrageenan', e410: 'locust bean gum', e412: 'guar gum', e415: 'xanthan gum', e418: 'gellan gum',
  e432: 'polysorbate', e433: 'polysorbate', e435: 'polysorbate', e436: 'polysorbate', e466: 'cellulose gum',
  e471: 'mono and diglycerides', e472e: 'DATEM', e475: 'polyglycerol esters', e481: 'sodium stearoyl lactylate',
  e482: 'calcium stearoyl lactylate', e491: 'sorbitan monostearate',
  // modified starches
  e1404: 'modified starch', e1412: 'modified starch', e1414: 'modified starch', e1420: 'modified starch',
  e1422: 'modified starch', e1442: 'modified starch', e1450: 'modified starch',
  // flavor enhancers
  e621: 'MSG', e627: 'disodium guanylate', e631: 'disodium inosinate', e635: 'flavor enhancer',
  // sweeteners
  e420: 'sorbitol', e950: 'acesulfame', e951: 'aspartame', e954: 'saccharin', e955: 'sucralose', e960: 'stevia',
  e961: 'neotame', e965: 'maltitol', e967: 'xylitol', e968: 'erythritol',
}

const MARKER_RES = TEXT_MARKERS.map((m) => ({ m, re: new RegExp(`(?:^|\\s)${m}(?=\\s|$)`) }))

/** Count top-level ingredients ("flour (wheat, niacin), water" → 2). */
export function countIngredients(text: string): number {
  let depth = 0
  let count = 0
  let current = ''
  for (const ch of text) {
    if (ch === '(' || ch === '[') depth++
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1)
    if ((ch === ',' || ch === ';') && depth === 0) {
      if (current.trim()) count++
      current = ''
    } else current += ch
  }
  if (current.replace(/[.\s]/g, '')) count++
  return count
}

export function findMarkers(ingredients: string | undefined, additiveTags: string[] = []): string[] {
  const found = new Set<string>()
  if (ingredients) {
    const n = normalizeText(ingredients)
    for (const { m, re } of MARKER_RES) {
      // "maltodextrin" inside "no maltodextrin" style claims is rare in ingredient lists; ignore negation here.
      if (re.test(n)) found.add(m)
    }
  }
  for (const tag of additiveTags) {
    const key = tag.toLowerCase().replace(/^en:/, '')
    if (TAG_MARKERS[key]) found.add(TAG_MARKERS[key].toLowerCase())
  }
  // collapse overlaps for display ("natural flavor" ⊂ "natural flavors", "diglycerides" ⊂ "mono and diglycerides")
  const list = [...found]
  return list.filter((m) => !list.some((o) => o !== m && o.includes(m)))
}

export function estimateNova(ingredients: string | undefined, additiveTags: string[] = []): Processing | undefined {
  if (!ingredients && additiveTags.length === 0) return undefined
  const markers = findMarkers(ingredients, additiveTags)
  if (markers.length) return { group: 4, source: 'estimate', markers }
  if (!ingredients) return undefined
  return { group: countIngredients(ingredients) <= 1 ? 1 : 3, source: 'estimate', markers: [] }
}

/** Use Open Food Facts' NOVA group if present, otherwise our estimate. Markers are always listed when found. */
export function processingOf(p: { nova?: number; ingredients?: string; additives: string[] }): Processing | undefined {
  const markers = findMarkers(p.ingredients, p.additives)
  if (p.nova && p.nova >= 1 && p.nova <= 4) return { group: p.nova as Nova, source: 'off', markers }
  return estimateNova(p.ingredients, p.additives)
}
