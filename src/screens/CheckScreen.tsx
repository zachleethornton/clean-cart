import { useState } from 'react'
import { Button } from '../components/ui'

const EXAMPLE = `- bread
- 2x oat milk
- Cereal (kids?)
- tortilla chips + salsa
- frosting for bday cake
- gum`

export function CheckScreen({
  text,
  onText,
  onCheck,
  editing,
}: {
  text: string
  onText: (t: string) => void
  onCheck: () => void
  editing: boolean
}) {
  const [pasteHint, setPasteHint] = useState('')

  const paste = async () => {
    setPasteHint('')
    try {
      const clip = await navigator.clipboard.readText()
      if (clip.trim()) onText(text.trim() ? `${text.trim()}\n${clip}` : clip)
      else setPasteHint('Your clipboard is empty. Copy your list in Notes first.')
    } catch {
      setPasteHint('Your browser blocked clipboard access. Long-press the box below and tap Paste instead.')
    }
  }

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold">{editing ? 'Edit your list' : 'What’s on your list?'}</h1>
        <p className="text-muted">Paste it straight from Notes. Messy is fine: bullets, “2x”, notes in brackets.</p>
      </header>

      <Button onClick={paste} className="w-full">
        <span aria-hidden="true">📋 </span>Paste from clipboard
      </Button>
      {pasteHint && (
        <p role="status" className="rounded-lg bg-info-bg px-3 py-2 text-info-ink">
          {pasteHint}
        </p>
      )}

      <label htmlFor="list" className="sr-only">
        Grocery list
      </label>
      <textarea
        id="list"
        value={text}
        onChange={(e) => onText(e.target.value)}
        rows={11}
        placeholder={'bread\n2x oat milk\ncereal (kids?)\n…'}
        className="w-full rounded-2xl border border-line bg-card p-4 text-[17px] leading-relaxed text-ink placeholder:text-muted"
        autoCapitalize="none"
        spellCheck={false}
      />

      <Button variant="primary" className="w-full py-3 text-lg" disabled={!text.trim()} onClick={onCheck}>
        Check my list
      </Button>
      <div className="flex justify-between">
        {!text.trim() ? (
          <Button variant="ghost" onClick={() => onText(EXAMPLE)}>
            Try an example
          </Button>
        ) : (
          <Button variant="ghost" onClick={() => onText('')}>
            Clear
          </Button>
        )}
      </div>
    </div>
  )
}
