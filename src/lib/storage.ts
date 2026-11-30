import { useCallback, useEffect, useState } from 'react'
import type { SavedList, Settings } from './types'

const PREFIX = 'cleancart:'

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false // storage full or disabled (private mode); the app keeps working in memory
  }
}

export function removeKey(key: string) {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* ignore */
  }
}

/** useState that persists to localStorage. */
export function usePersistent<T>(key: string, initial: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => readJSON(key, initial))
  useEffect(() => {
    writeJSON(key, value)
  }, [key, value])
  const set = useCallback((v: T | ((prev: T) => T)) => setValue(v), [])
  return [value, set]
}

export const DEFAULT_SETTINGS: Settings = { vegan: false, strictness: 'all', state: '', avoid: [] }

export type { SavedList }
