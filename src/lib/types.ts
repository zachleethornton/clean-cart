/** Regulatory categories. A warning label is never a ban. */
export type StatusKind =
  | 'banned' // not permitted / not authorized for this use in food
  | 'restricted' // permitted only in narrow uses or foods
  | 'warning_label' // permitted, but the label must carry a warning
  | 'allowed' // permitted (normal limits apply)
  | 'unclear' // we could not verify the current status with confidence

export type RegionKey = 'EU' | 'UK' | 'CA' | 'JP' | 'ANZ' | 'US'

export const FOREIGN_REGIONS: RegionKey[] = ['EU', 'UK', 'CA', 'JP', 'ANZ']

export const REGION_LABELS: Record<RegionKey, string> = {
  EU: 'European Union',
  UK: 'United Kingdom',
  CA: 'Canada',
  JP: 'Japan',
  ANZ: 'Australia / New Zealand',
  US: 'United States (federal)',
}

export interface RegionStatus {
  status: StatusKind
  /** ISO date the rule takes / took effect. A future date means "not yet in effect". */
  effective?: string
  note?: string
  source?: string
}

export interface StateLaw {
  state: string
  status: StatusKind
  effective?: string
  /** Scope when narrower than "all food sold", e.g. "school meals only". */
  scope?: string
  law: string
  note?: string
  source?: string
}

export interface Source {
  title: string
  url: string
}

export type Evidence = 'strong' | 'moderate' | 'limited' | 'contested'

export interface CategoryUse {
  category: string
  /** 'common' = shows up in many products in this category; 'sometimes' = some products. */
  prevalence: 'common' | 'sometimes'
}

export interface Additive {
  id: string
  name: string
  /** Short display name for chips. */
  short: string
  aliases: string[]
  eNumber?: string
  /** 'ingredient' shows up on a label; 'farm_practice' never appears in the ingredient list. */
  kind: 'ingredient' | 'farm_practice'
  animalOnly: boolean
  regions: Record<RegionKey, RegionStatus>
  usStates: StateLaw[]
  concern: string
  evidence: Evidence
  evidenceNote: string
  categories: CategoryUse[]
  /** What to look for (or look for instead) when you can't read it from the ingredient list. */
  shopperTip: string
  sources: Source[]
  lastVerified: string
  /** Anything we could not confirm with confidence. Shown in the app. */
  uncertain?: string
}

export interface Myth {
  name: string
  claim: string
  reality: string
  source: Source
}

/** 'processed' = everything in 'all', plus ultra-processed food flags and less-processed swaps. */
export type Strictness = 'bans' | 'all' | 'processed'

export interface Settings {
  vegan: boolean
  strictness: Strictness
  /** Optional US state, so state laws for your state are called out. */
  state: string
  /** Profile: allergens and diets to avoid (ids from data/allergens.ts). Vegan is stored in `vegan`. */
  avoid?: string[]
}

export interface ParsedItem {
  id: string
  raw: string
  name: string
  qty?: string
  note?: string
  categoryId: string
  /** How confident the category match was. 'none' → user should pick. */
  match: 'exact' | 'fuzzy' | 'none'
  checked?: boolean
}

export interface SavedList {
  id: string
  name: string
  text: string
  items: ParsedItem[]
  createdAt: number
  updatedAt: number
}
