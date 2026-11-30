import { describe, expect, it } from 'vitest'
import { CATEGORY_BY_ID } from '../data/categories'
import { assessCategory, describeStatus, flagLevel, isVisible } from './assess'
import { KB, KB_BY_ID } from './kb'
import type { Settings } from './types'
import { FOREIGN_REGIONS } from './types'

const TODAY = '2026-11-30'
const all: Settings = { vegan: false, strictness: 'all', state: '' }
const bans: Settings = { vegan: false, strictness: 'bans', state: '' }
const vegan: Settings = { vegan: true, strictness: 'all', state: '' }

describe('knowledge base integrity', () => {
  it.each(KB.map((a) => [a.id, a] as const))('%s has required fields', (_id, a) => {
    expect(a.sources.length).toBeGreaterThan(0)
    for (const s of a.sources) expect(s.url).toMatch(/^https:\/\//)
    expect(a.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(a.concern.length).toBeGreaterThan(20)
    for (const r of [...FOREIGN_REGIONS, 'US' as const]) expect(a.regions[r]).toBeDefined()
    for (const c of a.categories) expect(CATEGORY_BY_ID[c.category], c.category).toBeDefined()
  })
  it('ids are unique', () => {
    expect(new Set(KB.map((a) => a.id)).size).toBe(KB.length)
  })
})

describe('flagLevel', () => {
  it('treats a foreign ban as strong', () => {
    expect(flagLevel(KB_BY_ID['potassium-bromate'], TODAY)).toBe('strong')
    expect(flagLevel(KB_BY_ID['titanium-dioxide'], TODAY)).toBe('strong')
  })
  it('treats warning labels as caution, never as a ban', () => {
    expect(flagLevel(KB_BY_ID['red-40'], TODAY)).toBe('caution')
    expect(flagLevel(KB_BY_ID['yellow-5'], TODAY)).toBe('caution')
  })
  it('handles a US ban that is adopted but not yet in effect', () => {
    expect(flagLevel(KB_BY_ID['red-3'], '2026-11-30')).toBe('pending')
    expect(flagLevel(KB_BY_ID['red-3'], '2027-02-01')).toBe('gone')
  })
  it('treats BVO as already gone from US shelves', () => {
    expect(flagLevel(KB_BY_ID['bvo'], TODAY)).toBe('gone')
  })
})

describe('settings', () => {
  it('vegan mode hides animal-only items', () => {
    expect(isVisible(KB_BY_ID['rbst'], vegan, TODAY)).toBe(false)
    expect(isVisible(KB_BY_ID['ractopamine'], vegan, TODAY)).toBe(false)
    expect(isVisible(KB_BY_ID['titanium-dioxide'], vegan, TODAY)).toBe(true)
  })
  it('"bans only" hides warning-label-only dyes', () => {
    expect(isVisible(KB_BY_ID['red-40'], bans, TODAY)).toBe(false)
    expect(isVisible(KB_BY_ID['red-40'], all, TODAY)).toBe(true)
    expect(isVisible(KB_BY_ID['red-3'], bans, TODAY)).toBe(true)
  })
})

describe('assessCategory', () => {
  it('flags frosting strongly (titanium dioxide is common)', () => {
    expect(assessCategory('frosting', KB, all, TODAY).badge).toBe('often')
  })
  it('kids cereal: "check the label" in bans mode, more detail in all mode', () => {
    const a = assessCategory('cereal', KB, all, TODAY)
    expect(a.additives.map((x) => x.additive.id)).toContain('red-40')
    expect(assessCategory('cereal', KB, bans, TODAY).additives.map((x) => x.additive.id)).not.toContain('red-40')
  })
  it('plant milk is usually fine; dairy milk depends on the vegan filter', () => {
    expect(assessCategory('dairy-alt', KB, vegan, TODAY).badge).toBe('fine')
    expect(assessCategory('dairy-milk', KB, all, TODAY).badge).toBe('check')
    expect(assessCategory('dairy-milk', KB, vegan, TODAY).badge).toBe('fine')
  })
  it('produce is fine', () => {
    expect(assessCategory('vegetables', KB, all, TODAY).badge).toBe('fine')
  })
})

describe('describeStatus', () => {
  it('says "takes effect" for future bans', () => {
    expect(describeStatus({ status: 'banned', effective: '2027-01-15' }, TODAY)).toMatch(/takes effect Jan 15, 2027/)
  })
  it('never calls a warning label a ban', () => {
    expect(describeStatus({ status: 'warning_label' }, TODAY)).toBe('Warning label required')
  })
})

describe('processed strictness', () => {
  it('shows the same additives as "all"', () => {
    const processed: Settings = { vegan: false, strictness: 'processed', state: '' }
    for (const a of KB) expect(isVisible(a, processed, TODAY)).toBe(isVisible(a, all, TODAY))
  })
})
