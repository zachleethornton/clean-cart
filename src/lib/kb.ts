import additivesJson from '../data/additives.json'
import mythsJson from '../data/myths.json'
import type { Additive, Myth } from './types'

export const KB = additivesJson as Additive[]
export const MYTHS = mythsJson as Myth[]
export const KB_BY_ID: Record<string, Additive> = Object.fromEntries(KB.map((a) => [a.id, a]))
