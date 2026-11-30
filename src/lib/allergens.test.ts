import { describe, expect, it } from 'vitest'
import { CATEGORY_BY_ID } from '../data/categories'
import { PROFILE_BY_ID, PROFILE_ITEMS } from '../data/allergens'
import { categoryProfileNotes, checkProduct, profileIds, profileSearchFilter, splitTraces, worstStatus } from './allergens'
import { isVisible } from './assess'
import { KB_BY_ID } from './kb'
import type { Settings } from './types'

const items = (...ids: string[]) => ids.map((id) => PROFILE_BY_ID[id])
const hits = (ingredients: string, ids: string[], extra: Record<string, string[]> = {}) =>
  checkProduct({ ingredients, ...extra }, items(...ids)).hits.map((h) => `${h.item.id}:${h.status}`)
const base: Settings = { vegan: false, strictness: 'all', state: '', avoid: [] }

describe('profile data integrity', () => {
  it.each(PROFILE_ITEMS.map((p) => [p.id, p] as const))('%s', (_id, p) => {
    expect(p.keywords.length).toBeGreaterThan(0)
    expect(p.swap.length).toBeGreaterThan(10)
    for (const c of [...p.often, ...p.sometimes, ...Object.keys(p.categorySwaps ?? {})]) {
      expect(CATEGORY_BY_ID[c], `${p.id} → ${c}`).toBeDefined()
    }
  })
  it('has the 9 US major allergens', () => {
    expect(PROFILE_ITEMS.filter((p) => p.group === 'major').map((p) => p.id).sort()).toEqual(
      ['egg', 'fish', 'milk', 'peanut', 'sesame', 'shellfish', 'soy', 'tree-nuts', 'wheat'].sort(),
    )
  })
  it('keeps coconut out of tree nuts (FDA 2025)', () => {
    expect(PROFILE_BY_ID['coconut'].group).toBe('other')
    expect(checkProduct({ ingredients: 'Coconut oil, sugar' }, items('tree-nuts')).hits).toEqual([])
  })
})

describe('checkProduct – contains', () => {
  it('finds milk under many names, but not plant "milks" or nut butters', () => {
    expect(hits('Enriched flour, whey, salt', ['milk'])).toEqual(['milk:contains'])
    expect(hits('Sugar, sodium caseinate', ['milk'])).toEqual(['milk:contains'])
    expect(hits('Oatmilk (water, oats), sea salt', ['milk'])).toEqual([])
    expect(hits('Coconut milk, peanut butter, cocoa butter', ['milk'])).toEqual([])
    expect(hits('Cream of tartar, flour', ['milk'])).toEqual([])
  })
  it('handles the US "Contains:" statement', () => {
    expect(hits('Wheat flour, water. CONTAINS: WHEAT, MILK, SOY.', ['milk', 'soy', 'egg'])).toEqual([
      'milk:contains',
      'soy:contains',
    ])
  })
  it('does not confuse similar words', () => {
    expect(hits('Eggplant, olive oil', ['egg'])).toEqual([])
    expect(hits('Buckwheat flour, water', ['wheat'])).toEqual([])
    expect(hits('Nutmeg, butternut squash, water chestnuts', ['tree-nuts'])).toEqual([])
    expect(hits('Roasted peanuts, salt', ['tree-nuts'])).toEqual([])
    expect(hits('Roasted peanuts, salt', ['peanut'])).toEqual(['peanut:contains'])
    expect(hits('Gluten-free oats, maple syrup', ['gluten'])).toEqual([])
  })
  it('finds specific tree nuts and the generic tree-nut option', () => {
    expect(hits('Sugar, almonds, cocoa', ['almond', 'cashew', 'tree-nuts'])).toEqual(['almond:contains', 'tree-nuts:contains'])
    expect(hits('Basil, pine nuts, parmesan', ['pine-nut'])).toEqual(['pine-nut:contains'])
    expect(hits('Hazelnut spread (sugar, palm oil, hazelnuts)', ['hazelnut'])).toEqual(['hazelnut:contains'])
  })
  it('gluten: wheat/barley/malt contain, plain oats are "check"', () => {
    expect(hits('Rice, sugar, barley malt syrup', ['gluten'])).toEqual(['gluten:contains'])
    expect(hits('Whole grain oats, sugar', ['gluten'])).toEqual(['gluten:unclear'])
    expect(hits('Rice flour, sugar', ['gluten'])).toEqual([])
  })
  it('vegan & vegetarian', () => {
    expect(hits('Sugar, gelatin, carmine', ['vegan', 'vegetarian'])).toEqual(['vegan:contains', 'vegetarian:contains'])
    expect(hits('Flour, honey, yeast', ['vegan', 'vegetarian'])).toEqual(['vegan:contains'])
    expect(hits('Flour, water, yeast, salt', ['vegan'])).toEqual([])
    expect(hits('Juice, vitamin D3', ['vegan'])).toEqual(['vegan:unclear'])
  })
})

describe('checkProduct – may contain', () => {
  it('splits cross-contact statements from ingredients', () => {
    expect(splitTraces('sugar cocoa may contain peanuts and tree nuts')).toEqual({
      main: 'sugar cocoa ',
      traces: 'may contain peanuts and tree nuts',
    })
    expect(hits('Sugar, cocoa butter. May contain peanuts and tree nuts.', ['peanut', 'tree-nuts', 'milk'])).toEqual([
      'peanut:traces',
      'tree-nuts:traces',
    ])
    expect(hits('Oats, sugar. Manufactured in a facility that also processes milk and soy.', ['milk'])).toEqual([
      'milk:traces',
    ])
  })
  it('uses Open Food Facts allergen and trace tags', () => {
    expect(hits('', ['soy'], { allergens: ['en:soybeans'] })).toEqual(['soy:contains'])
    expect(hits('Flour, sugar', ['sesame'], { traces: ['en:sesame-seeds'] })).toEqual(['sesame:traces'])
  })
  it('a generic nut tag is "unclear" for a specific nut, "contains" for all tree nuts', () => {
    expect(hits('Sugar, flour', ['walnut', 'tree-nuts'], { allergens: ['en:nuts'] })).toEqual([
      'walnut:unclear',
      'tree-nuts:contains',
    ])
  })
  it('a gluten tag is "unclear" for wheat (could be barley or rye)', () => {
    expect(hits('Barley, water', ['wheat'], { allergens: ['en:gluten'] })).toEqual(['wheat:unclear'])
  })
  it('trusts OFF vegan analysis and gluten-free labels', () => {
    expect(hits('Sugar, vitamin D3', ['vegan'], { analysis: ['en:vegan'] })).toEqual([])
    expect(hits('Oats, sugar', ['gluten'], { labels: ['en:no-gluten'] })).toEqual([])
  })
})

describe('unknown products', () => {
  it('no data → unknown, never "ok"', () => {
    const c = checkProduct({}, items('milk'))
    expect(c.known).toBe(false)
    expect(worstStatus(c)).toBe('unknown')
  })
})

describe('profile settings', () => {
  it('vegan setting counts as a profile item', () => {
    expect(profileIds({ ...base, vegan: true, avoid: ['peanut'] }).sort()).toEqual(['peanut', 'vegan'])
  })
  it('handles old saved settings without avoid', () => {
    const old = { vegan: false, strictness: 'all', state: '' } as Settings
    expect(profileIds(old)).toEqual([])
  })
  it('vegetarian hides meat-only farm practices but keeps rBST (dairy)', () => {
    const veg = { ...base, avoid: ['vegetarian'] }
    expect(isVisible(KB_BY_ID['ractopamine'], veg)).toBe(false)
    expect(isVisible(KB_BY_ID['poultry-washes'], veg)).toBe(false)
    expect(isVisible(KB_BY_ID['rbst'], veg)).toBe(true)
  })
  it('category notes put "often" first and use category-specific swaps', () => {
    const notes = categoryProfileNotes('bread', { ...base, avoid: ['sesame', 'gluten'] })
    expect(notes.map((n) => `${n.item.id}:${n.likelihood}`)).toEqual(['gluten:often', 'sesame:sometimes'])
    expect(notes[0].swap).toMatch(/gluten-free bread/i)
  })
  it('builds an Open Food Facts exclusion filter', () => {
    expect(profileSearchFilter({ ...base, vegan: true, avoid: ['peanut'] })).toBe(
      'NOT allergens:"en:peanuts" AND NOT traces:"en:peanuts" AND ingredients_analysis_tags:"en:vegan"',
    )
    expect(profileSearchFilter(base)).toBeUndefined()
  })
})
