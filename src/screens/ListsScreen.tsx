import { useState } from 'react'
import { Button, Card } from '../components/ui'
import type { SavedList } from '../lib/types'

export function ListsScreen({
  lists,
  currentId,
  onOpen,
  onRename,
  onDelete,
  onNew,
}: {
  lists: SavedList[]
  currentId: string | null
  onOpen: (id: string) => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
  onNew: () => void
}) {
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const sorted = [...lists].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <div className="space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Saved lists</h1>
        <Button variant="primary" onClick={onNew}>
          New list
        </Button>
      </header>
      {sorted.length === 0 && <p className="text-muted">Lists you check are saved here automatically.</p>}
      <ul className="space-y-3">
        {sorted.map((l) => {
          const done = l.items.filter((i) => i.checked).length
          return (
            <li key={l.id}>
              <Card className={l.id === currentId ? 'border-brand' : ''}>
                {editing === l.id ? (
                  <form
                    className="flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault()
                      if (draft.trim()) onRename(l.id, draft.trim())
                      setEditing(null)
                    }}
                  >
                    <label htmlFor={`name-${l.id}`} className="sr-only">
                      List name
                    </label>
                    <input
                      id={`name-${l.id}`}
                      autoFocus
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-card px-3 text-[17px]"
                    />
                    <Button type="submit" variant="primary">
                      Save
                    </Button>
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpen(l.id)}
                      className="block min-h-11 w-full text-left"
                      aria-label={`Open ${l.name}`}
                    >
                      <span className="block text-lg font-semibold break-words">{l.name}</span>
                      <span className="text-sm text-muted">
                        {l.items.length} items · {done} checked off · {new Date(l.updatedAt).toLocaleDateString()}
                      </span>
                    </button>
                    <div className="mt-2 flex gap-2">
                      <Button onClick={() => onOpen(l.id)}>Open</Button>
                      <Button
                        onClick={() => {
                          setEditing(l.id)
                          setDraft(l.name)
                        }}
                      >
                        Rename
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => {
                          if (confirm(`Delete “${l.name}”? This can’t be undone.`)) onDelete(l.id)
                        }}
                      >
                        Delete
                      </Button>
                    </div>
                  </>
                )}
              </Card>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
