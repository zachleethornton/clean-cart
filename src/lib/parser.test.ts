import { describe, expect, it } from 'vitest'
import { editDistance, matchCategory, parseList, singular } from './parser'

const simple = (text: string) => parseList(text).map(({ name, qty, note, categoryId }) => ({ name, qty, note, categoryId }))

describe('the example list from the brief', () => {
  it('parses every line into the right category', () => {
    const out = simple(`- bread
- 2x oat milk
- Cereal (kids?)
- tortilla chips + salsa
- frosting for bday cake
- gum`)
    expect(out).toEqual([
      { name: 'bread', qty: undefined, note: undefined, categoryId: 'bread' },
      { name: 'oat milk', qty: '2', note: undefined, categoryId: 'dairy-alt' },
      { name: 'Cereal', qty: undefined, note: 'kids?', categoryId: 'cereal' },
      { name: 'tortilla chips', qty: undefined, note: undefined, categoryId: 'chips' },
      { name: 'salsa', qty: undefined, note: undefined, categoryId: 'salsa' },
      { name: 'frosting', qty: undefined, note: 'for bday cake', categoryId: 'frosting' },
      { name: 'gum', qty: undefined, note: undefined, categoryId: 'gum' },
    ])
  })
})

describe('bullets, checkboxes, numbering, emoji', () => {
  it.each([
    ['• eggs', 'eggs'],
    ['* eggs', 'eggs'],
    ['◦ eggs', 'eggs'],
    ['- [ ] eggs', 'eggs'],
    ['[x] eggs', 'eggs'],
    ['☐ eggs', 'eggs'],
    ['✅ eggs', 'eggs'],
    ['1. eggs', 'eggs'],
    ['2) eggs', 'eggs'],
    ['🥚 eggs', 'eggs'],
    ['   -   eggs   ', 'eggs'],
  ])('%s', (line, name) => {
    expect(simple(line)[0]).toMatchObject({ name, categoryId: 'eggs' })
  })
  it('skips blank lines and headings', () => {
    expect(simple('Groceries:\n\n- milk\nCostco:\n\n')).toHaveLength(1)
    expect(simple('Shopping list\nbread')).toHaveLength(1)
  })
})

describe('quantities', () => {
  it.each([
    ['2x oat milk', 'oat milk', '2'],
    ['2 x oat milk', 'oat milk', '2'],
    ['x2 oat milk', 'oat milk', '2'],
    ['oat milk x2', 'oat milk', '2'],
    ['oat milk 2x', 'oat milk', '2'],
    ['eggs (2)', 'eggs', '2'],
    ['3 cans black beans', 'black beans', '3 cans'],
    ['2 lbs ground beef', 'ground beef', '2 lbs'],
    ['a bag of chips', 'chips', 'a bag'],
    ['1/2 gallon milk', 'milk', '1/2 gallon'],
    ['dozen eggs', 'eggs', 'dozen'],
    ['a couple avocados', 'avocados', 'a couple'],
  ])('%s', (line, name, qty) => {
    expect(simple(line)[0]).toMatchObject({ name, qty })
  })
  it('does not treat "2%" as a quantity', () => {
    expect(simple('2% milk')[0]).toMatchObject({ categoryId: 'dairy-milk' })
  })
})

describe('combined items', () => {
  it('splits on + , ; and /', () => {
    expect(simple('chips + salsa').map((i) => i.name)).toEqual(['chips', 'salsa'])
    expect(simple('milk, eggs, bread').map((i) => i.name)).toEqual(['milk', 'eggs', 'bread'])
    expect(simple('salt/pepper').map((i) => i.name)).toEqual(['salt', 'pepper'])
  })
  it('splits "and" only when both halves are real items', () => {
    expect(simple('chips and dip').map((i) => i.name)).toEqual(['chips', 'dip'])
    expect(simple('mac and cheese').map((i) => i.categoryId)).toEqual(['boxed-meals'])
    expect(simple('mac & cheese').map((i) => i.categoryId)).toEqual(['boxed-meals'])
    expect(simple('half and half').map((i) => i.categoryId)).toEqual(['dairy-milk'])
    expect(simple('M&Ms').map((i) => i.categoryId)).toEqual(['candy'])
  })
  it('shares a parenthetical note across split items', () => {
    expect(simple('chips + salsa (party)').map((i) => i.note)).toEqual(['party', 'party'])
  })
})

describe('category matching', () => {
  it.each([
    ['whole wheat bread', 'bread'],
    ['hamburger buns', 'bread'],
    ['chocolate milk', 'dairy-milk'],
    ['cream cheese', 'cheese'],
    ['cheese crackers', 'snacks'],
    ['ice cream', 'ice-cream'],
    ['orange juice', 'juice'],
    ['oranges', 'fruit'],
    ['maraschino cherries', 'cherries'],
    ['cherries', 'fruit'],
    ['pop tarts', 'cereal'],
    ['gatorade', 'sports-drinks'],
    ['Doritos', 'chips'],
    ['sprinkles', 'frosting'],
    ['birthday cake', 'baked-goods'],
    ['frozen pizza', 'frozen-meals'],
    ['almond milk', 'dairy-alt'],
    ['tofu', 'plant-protein'],
    ['paper towels', 'household'],
    ['Skittles', 'candy'],
    ['strawberries', 'fruit'],
    ['tomatoes', 'vegetables'],
  ])('%s → %s', (name, cat) => {
    expect(matchCategory(name).categoryId).toBe(cat)
  })

  it.each([
    ['bred', 'bread'],
    ['cereral', 'cereal'],
    ['tortila chips', 'chips'],
    ['brocoli', 'vegetables'],
    ['yoghurt', 'yogurt'],
    ['frostng', 'frosting'],
    ['bananna', 'fruit'],
  ])('typo %s → %s', (name, cat) => {
    const m = matchCategory(name)
    expect(m.categoryId).toBe(cat)
    expect(m.match).not.toBe('none')
  })

  it('returns "other" for unknown things', () => {
    expect(matchCategory('xyzzy')).toEqual({ categoryId: 'other', match: 'none' })
  })
  it('does not fuzzy-match very short words', () => {
    expect(matchCategory('gun').categoryId).toBe('other')
  })
})

describe('messy real-world list', () => {
  it('handles a realistic Notes paste', () => {
    const out = simple(`Groceries 🛒
• Bananas
• 2x oat milk!!
• Bread (the good one from the bakery)
• eggs x2
• Pasta + marinara
• snacks for kids lunches
• Gatorade (red for Sam?)
• paper towels
• chips and dip
• something for dessert
`)
    expect(out.map((i) => i.categoryId)).toEqual([
      'fruit',
      'dairy-alt',
      'bread',
      'eggs',
      'grains',
      'condiments',
      'snacks',
      'sports-drinks',
      'household',
      'chips',
      'salsa',
      'other',
    ])
    expect(out[2].note).toBe('the good one from the bakery')
    expect(out[6].note).toBe('for kids lunches')
  })
})

describe('helpers', () => {
  it('singular', () => {
    expect(singular('cherries')).toBe('cherry')
    expect(singular('tomatoes')).toBe('tomato')
    expect(singular('chips')).toBe('chip')
    expect(singular('hummus')).toBe('hummus')
    expect(singular('boxes')).toBe('box')
  })
  it('editDistance counts transpositions as one edit', () => {
    expect(editDistance('bread', 'braed')).toBe(1)
    expect(editDistance('cereal', 'cereral')).toBe(1)
  })
})
