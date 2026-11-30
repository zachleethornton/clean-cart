import { describe, expect, it } from 'vitest'
import { countIngredients, estimateNova, findMarkers, processingOf } from './processing'

describe('countIngredients', () => {
  it('counts top-level ingredients only', () => {
    expect(countIngredients('Enriched flour (wheat flour, niacin, iron), water, salt.')).toBe(3)
    expect(countIngredients('Rolled oats')).toBe(1)
    expect(countIngredients('Sugar, corn syrup [corn, water]; salt')).toBe(3)
  })
})

describe('findMarkers', () => {
  it('finds industrial ingredients and cosmetic additives in text', () => {
    expect(
      findMarkers('Sugar, high fructose corn syrup, mono- and diglycerides, natural flavors, Red 40').sort(),
    ).toEqual(['high fructose corn syrup', 'mono and diglycerides', 'natural flavors', 'red 40'])
    expect(findMarkers('Oatmilk (water, oats), rapeseed oil, gellan gum, sea salt')).toEqual(['gellan gum'])
    expect(findMarkers('Water, sucralose, acesulfame potassium')).toContain('sucralose')
  })
  it('uses Open Food Facts additive tags', () => {
    expect(findMarkers(undefined, ['en:e471', 'en:e330'])).toEqual(['mono and diglycerides'])
    expect(findMarkers('', ['en:e129'])).toEqual(['added color'])
  })
  it('does not flag simple ingredient lists', () => {
    expect(findMarkers('Whole grain oats')).toEqual([])
    expect(findMarkers('Tomatoes, onions, jalapeño peppers, cilantro, salt, vinegar, garlic')).toEqual([])
    expect(findMarkers('Peanuts, salt')).toEqual([])
    // citric acid (E330) and pectin aren't cosmetic markers
    expect(findMarkers('Strawberries, sugar, pectin, citric acid', ['en:e440', 'en:e330'])).toEqual([])
  })
})

describe('estimateNova', () => {
  it('estimates group 4 when markers are present', () => {
    expect(estimateNova('Flour, sugar, artificial flavor')).toMatchObject({ group: 4, source: 'estimate' })
  })
  it('single ingredient → group 1, short simple list → group 3', () => {
    expect(estimateNova('Rolled oats')?.group).toBe(1)
    expect(estimateNova('Wheat flour, water, salt, yeast')?.group).toBe(3)
  })
  it('returns undefined with no data', () => {
    expect(estimateNova(undefined, [])).toBeUndefined()
  })
})

describe('processingOf', () => {
  it("prefers Open Food Facts' NOVA group", () => {
    expect(processingOf({ nova: 3, ingredients: 'Oats, natural flavor', additives: [] })).toEqual({
      group: 3,
      source: 'off',
      markers: ['natural flavor'],
    })
  })
  it('falls back to the estimate', () => {
    expect(processingOf({ ingredients: 'Corn, oil, maltodextrin', additives: [] })?.source).toBe('estimate')
  })
})

describe('classifyProducts with processing', async () => {
  const { classifyProducts } = await import('./products')
  const settings = { vegan: false, strictness: 'processed' as const, state: '' }
  const p = (code: string, ingredients: string, nova?: number) => ({ code, name: code, brands: '', ingredients, additives: [], nova })
  it('splits clean products into less-processed and ultra-processed', () => {
    const r = classifyProducts(
      [
        p('dyed', 'Sugar, Red 40', 4),
        p('upf', 'Oats, sugar, natural flavor', 4),
        p('simple', 'Whole grain oats', 1),
        p('estimated', 'Wheat, sugar, salt'),
        p('estimatedUpf', 'Wheat, maltodextrin'),
      ],
      settings,
    )
    expect(r.flagged.map((x) => x.product.code)).toEqual(['dyed'])
    expect(r.lessProcessed.map((x) => x.product.code)).toEqual(['simple', 'estimated'])
    expect(r.ultraProcessed.map((x) => x.product.code)).toEqual(['upf', 'estimatedUpf'])
  })
})
