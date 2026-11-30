import { useEffect, useState } from 'react'
import { parseList } from './lib/parser'
import { DEFAULT_SETTINGS, usePersistent } from './lib/storage'
import type { ParsedItem, SavedList, Settings } from './lib/types'
import { AboutScreen } from './screens/AboutScreen'
import { CheckScreen } from './screens/CheckScreen'
import { ListsScreen } from './screens/ListsScreen'
import { ResultsScreen } from './screens/ResultsScreen'
import { ScanScreen } from './screens/ScanScreen'
import { SettingsScreen } from './screens/SettingsScreen'

type Tab = 'check' | 'lists' | 'scan' | 'settings' | 'about'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'check', label: 'List', icon: '🛒' },
  { id: 'lists', label: 'Saved', icon: '🗂️' },
  { id: 'scan', label: 'Scan', icon: '🔍' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
  { id: 'about', label: 'About', icon: 'ℹ️' },
]

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}

function defaultName() {
  return `List – ${new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}`
}

/** Keep check-marks and manual category fixes when the text of a list is edited and re-checked. */
function mergeItems(next: ParsedItem[], prev: ParsedItem[]): ParsedItem[] {
  return next.map((item) => {
    const old = prev.find((p) => p.raw === item.raw && p.name.toLowerCase() === item.name.toLowerCase())
    return old ? { ...item, id: old.id, checked: old.checked, categoryId: old.categoryId, match: old.match } : item
  })
}

export default function App() {
  const [settings, setSettings] = usePersistent<Settings>('settings', DEFAULT_SETTINGS)
  const [lists, setLists] = usePersistent<SavedList[]>('lists', [])
  const [currentId, setCurrentId] = usePersistent<string | null>('current', null)
  const [draft, setDraft] = usePersistent<string>('draft', '')
  const [tab, setTab] = useState<Tab>('check')
  const [editing, setEditing] = useState(false)
  const online = useOnline()

  const current = lists.find((l) => l.id === currentId) ?? null
  const showResults = tab === 'check' && current && !editing

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [tab, editing, currentId])

  const check = () => {
    const items = parseList(draft)
    if (!items.length) return
    const now = Date.now()
    if (editing && current) {
      const updated = { ...current, text: draft, items: mergeItems(items, current.items), updatedAt: now }
      setLists(lists.map((l) => (l.id === current.id ? updated : l)))
    } else {
      const list: SavedList = { id: `l${now.toString(36)}`, name: defaultName(), text: draft, items, createdAt: now, updatedAt: now }
      setLists([list, ...lists])
      setCurrentId(list.id)
    }
    setEditing(false)
    setDraft('')
  }

  const updateList = (list: SavedList) => setLists((ls) => ls.map((l) => (l.id === list.id ? list : l)))

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:p-2">
        Skip to content
      </a>
      <main id="main" className="pt-safe flex-1 px-4 pt-5 pb-28">
        {tab === 'check' &&
          (showResults ? (
            <ResultsScreen
              list={current}
              settings={settings}
              online={online}
              onUpdate={updateList}
              onEdit={() => {
                setDraft(current.text)
                setEditing(true)
              }}
              onNew={() => {
                setCurrentId(null)
                setDraft('')
              }}
            />
          ) : (
            <>
              <CheckScreen text={draft} onText={setDraft} onCheck={check} editing={editing} />
              {editing && (
                <button type="button" className="mt-3 min-h-11 w-full text-brand" onClick={() => setEditing(false)}>
                  Cancel editing
                </button>
              )}
            </>
          ))}
        {tab === 'lists' && (
          <ListsScreen
            lists={lists}
            currentId={currentId}
            onOpen={(id) => {
              setCurrentId(id)
              setEditing(false)
              setTab('check')
            }}
            onRename={(id, name) => setLists(lists.map((l) => (l.id === id ? { ...l, name, updatedAt: Date.now() } : l)))}
            onDelete={(id) => {
              setLists(lists.filter((l) => l.id !== id))
              if (id === currentId) setCurrentId(null)
            }}
            onNew={() => {
              setCurrentId(null)
              setEditing(false)
              setDraft('')
              setTab('check')
            }}
          />
        )}
        {tab === 'scan' && <ScanScreen settings={settings} online={online} />}
        {tab === 'settings' && (
          <SettingsScreen
            settings={settings}
            onChange={setSettings}
            onClearAll={() => {
              setLists([])
              setCurrentId(null)
              setDraft('')
              setSettings(DEFAULT_SETTINGS)
              try {
                Object.keys(localStorage)
                  .filter((k) => k.startsWith('cleancart:off-cache'))
                  .forEach((k) => localStorage.removeItem(k))
              } catch {
                /* ignore */
              }
            }}
          />
        )}
        {tab === 'about' && <AboutScreen settings={settings} />}
      </main>

      <nav
        aria-label="Main"
        className="pb-safe fixed inset-x-0 bottom-0 border-t border-line bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {TABS.map((t) => {
            const active = tab === t.id
            return (
              <li key={t.id}>
                <button
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    if (t.id === 'check' && tab === 'check' && current && !editing) return
                    setTab(t.id)
                  }}
                  className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-[13px] ${active ? 'font-semibold text-brand' : 'text-muted'}`}
                >
                  <span aria-hidden="true" className="text-xl leading-none">
                    {t.icon}
                  </span>
                  {t.label}
                </button>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
