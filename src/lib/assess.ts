import type { Additive, RegionKey, RegionStatus, Settings, StateLaw } from './types'
import { FOREIGN_REGIONS } from './types'

const MEAT_CATEGORIES = new Set(['beef', 'pork', 'poultry', 'deli-meat', 'seafood'])

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10)
}

export function inEffect(s: { effective?: string }, today = todayISO()): boolean {
  return !s.effective || s.effective <= today
}

/**
 * How strongly an additive is flagged, independent of any one food:
 * - 'strong'  banned in at least one peer country (in effect) while still allowed in the US
 * - 'pending' the US itself has adopted a ban that isn't in effect yet
 * - 'caution' only restricted or warning-label rules abroad
 * - 'gone'    already banned in the US (should no longer be on shelves)
 * - 'none'    doesn't meet the bar
 */
export type FlagLevel = 'strong' | 'pending' | 'caution' | 'gone' | 'none'

export function flagLevel(a: Additive, today = todayISO()): FlagLevel {
  const us = a.regions.US
  if (us.status === 'banned') return inEffect(us, today) ? 'gone' : 'pending'
  const foreign = FOREIGN_REGIONS.map((r) => a.regions[r])
  if (foreign.some((s) => s.status === 'banned' && inEffect(s, today))) return 'strong'
  if (foreign.some((s) => s.status === 'restricted' || s.status === 'warning_label')) return 'caution'
  return 'none'
}

/** Does this additive show up under the user's settings? */
export function isVisible(a: Additive, settings: Settings, today = todayISO()): boolean {
  if (settings.vegan && a.animalOnly) return false
  // Vegetarians still buy dairy, so only hide farm practices that are about meat.
  if (settings.avoid?.includes('vegetarian') && a.animalOnly && a.categories.every((c) => MEAT_CATEGORIES.has(c.category)))
    return false
  const level = flagLevel(a, today)
  if (level === 'none' || level === 'gone') return false
  if (settings.strictness === 'bans') return level === 'strong' || level === 'pending'
  return true
}

export type Badge = 'fine' | 'check' | 'often'

export const BADGE_TEXT: Record<Badge, string> = {
  fine: 'Usually fine',
  check: 'Check the label',
  often: 'Commonly contains flagged additives',
}

export interface CategoryAssessment {
  badge: Badge
  /** Visible additives relevant to this category, strongest/most common first. */
  additives: { additive: Additive; prevalence: 'common' | 'sometimes'; level: FlagLevel }[]
}

const LEVEL_RANK: Record<FlagLevel, number> = { strong: 0, pending: 1, caution: 2, gone: 3, none: 4 }

export function assessCategory(
  categoryId: string,
  kb: Additive[],
  settings: Settings,
  today = todayISO(),
): CategoryAssessment {
  const additives = kb
    .filter((a) => isVisible(a, settings, today))
    .flatMap((a) => {
      const use = a.categories.find((c) => c.category === categoryId)
      return use ? [{ additive: a, prevalence: use.prevalence, level: flagLevel(a, today) }] : []
    })
    .sort(
      (x, y) =>
        LEVEL_RANK[x.level] - LEVEL_RANK[y.level] ||
        (x.prevalence === y.prevalence ? 0 : x.prevalence === 'common' ? -1 : 1),
    )

  let badge: Badge = 'fine'
  if (additives.length) badge = 'check'
  // Reserve the strongest badge for additives that are common in this food AND banned abroad
  // (or already being banned in the US).
  if (additives.some((x) => x.prevalence === 'common' && (x.level === 'strong' || x.level === 'pending'))) {
    badge = 'often'
  }
  return { badge, additives }
}

export const STATUS_TEXT: Record<RegionStatus['status'], string> = {
  banned: 'Banned',
  restricted: 'Restricted',
  warning_label: 'Warning label required',
  allowed: 'Allowed',
  unclear: 'Not verified',
}

/** Human description of one region's status, including "takes effect" wording for future dates. */
export function describeStatus(s: RegionStatus | StateLaw, today = todayISO()): string {
  const base = STATUS_TEXT[s.status]
  if (!s.effective) return base
  const date = formatDate(s.effective)
  if (!inEffect(s, today)) {
    return s.status === 'banned' ? `Ban adopted, takes effect ${date}` : `${base} from ${date}`
  }
  return `${base} (since ${date})`
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

/** Short summary like "Banned in EU, UK, Canada" for chips. */
export function bannedWhere(a: Additive, today = todayISO()): string[] {
  const short: Record<RegionKey, string> = { EU: 'EU', UK: 'UK', CA: 'Canada', JP: 'Japan', ANZ: 'Australia/NZ', US: 'US' }
  return FOREIGN_REGIONS.filter((r) => a.regions[r].status === 'banned' && inEffect(a.regions[r], today)).map(
    (r) => short[r],
  )
}
