import { describe, expect, it } from 'vitest'
import { KB } from './kb'
import { findAdditives, normalizeText } from './matcher'

const ids = (text?: string, tags: string[] = []) => findAdditives(KB, text, tags).map((m) => m.additive.id).sort()

describe('normalizeText', () => {
  it('collapses FD&C / No. / # spellings', () => {
    expect(normalizeText('FD&C Red No. 40')).toBe('red 40')
    expect(normalizeText('Red #40 Lake')).toBe('red 40 lake')
    expect(normalizeText('FD&C Yellow No.5')).toBe('yellow 5')
  })
  it('normalizes E-numbers and INS numbers', () => {
    expect(normalizeText('E 171')).toBe('e171')
    expect(normalizeText('E-129')).toBe('e129')
    expect(normalizeText('INS 102')).toBe('e102')
  })
  it('keeps "no" when it is a negation, not a number prefix', () => {
    expect(normalizeText('No rBST')).toBe('no rbst')
  })
  it('strips accents and punctuation', () => {
    expect(normalizeText('Érythrosine (colour)')).toBe('erythrosine colour')
  })
})

describe('findAdditives – names and aliases', () => {
  it('finds dyes written many ways', () => {
    expect(ids('Sugar, corn syrup, FD&C Red No. 40, Yellow 5 Lake, Yellow #6')).toEqual(['red-40', 'yellow-5', 'yellow-6'])
    expect(ids('allura red AC')).toEqual(['red-40'])
    expect(ids('Contains tartrazine and sunset yellow FCF')).toEqual(['yellow-5', 'yellow-6'])
    expect(ids('Colors (Red 3, Blue 1)')).toEqual(['red-3'])
    expect(ids('erythrosine')).toEqual(['red-3'])
  })
  it('finds dough conditioners and preservatives', () => {
    expect(ids('Enriched bromated flour (wheat flour, potassium bromate), water, azodicarbonamide')).toEqual([
      'azodicarbonamide',
      'potassium-bromate',
    ])
    expect(ids('Preservatives (calcium propionate, propylparaben)')).toEqual(['propylparaben'])
    expect(ids('propyl paraben')).toEqual(['propylparaben'])
  })
  it('finds titanium dioxide by name, "color" wrapper, or E-number', () => {
    expect(ids('Sugar, Titanium Dioxide (Color), Carnauba Wax')).toEqual(['titanium-dioxide'])
    expect(ids('sugar, colour: E171')).toEqual(['titanium-dioxide'])
    expect(ids('sugar, colour: E 171')).toEqual(['titanium-dioxide'])
  })
  it('is case-insensitive', () => {
    expect(ids('BROMINATED VEGETABLE OIL')).toEqual(['bvo'])
  })
})

describe('findAdditives – E-numbers and OFF tags', () => {
  it('matches E-numbers in text', () => {
    expect(ids('E129, E102, E110')).toEqual(['red-40', 'yellow-5', 'yellow-6'])
    expect(ids('E127')).toEqual(['red-3'])
    expect(ids('flour treatment agent (E927a)')).toEqual(['azodicarbonamide'])
  })
  it('matches Open Food Facts additive tags', () => {
    expect(ids('', ['en:e171', 'en:e330'])).toEqual(['titanium-dioxide'])
    expect(ids(undefined, ['en:e129'])).toEqual(['red-40'])
  })
  it('does not double-count a text match and a tag match', () => {
    expect(findAdditives(KB, 'Red 40', ['en:e129'])).toHaveLength(1)
  })
})

describe('findAdditives – false positives', () => {
  it('does not match numbers that run on', () => {
    expect(ids('Red 400')).toEqual([])
    expect(ids('E1290')).toEqual([])
    expect(ids('Vitamin B12, iron')).toEqual([])
  })
  it('ignores "unbromated" and negated claims', () => {
    expect(ids('Unbromated unbleached enriched flour')).toEqual([])
    expect(ids('Milk from cows not treated with rBST')).toEqual([])
    expect(ids('no rbst')).toEqual([])
    expect(ids('titanium dioxide free')).toEqual([])
  })
  it('does not match words containing a short alias', () => {
    // "ada" is an alias for azodicarbonamide; it must not match inside other words.
    expect(ids('Made in Canada with adaptogens')).toEqual([])
  })
  it('handles clean ingredient lists', () => {
    expect(ids('Oats, water, sunflower oil, sea salt, calcium carbonate, vitamin D2')).toEqual([])
    expect(ids('')).toEqual([])
    expect(ids(undefined)).toEqual([])
  })
})
