import { PROFILE_GROUPS, PROFILE_ITEMS } from '../data/allergens'
import { profileIds } from '../lib/allergens'
import type { Settings } from '../lib/types'
import { Button, Card } from './ui'

/** "My profile": diets and allergens to avoid. Vegan is stored in settings.vegan, the rest in settings.avoid. */
export function ProfileEditor({ settings, onChange }: { settings: Settings; onChange: (s: Settings) => void }) {
  const selected = new Set(profileIds(settings))

  const toggle = (id: string, on: boolean) => {
    if (id === 'vegan') return onChange({ ...settings, vegan: on })
    const avoid = new Set(settings.avoid ?? [])
    if (on) avoid.add(id)
    else avoid.delete(id)
    onChange({ ...settings, avoid: [...avoid] })
  }

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">My profile: diet & allergens</h2>
        <p className="text-muted">
          We’ll point out foods and products that usually contain these, and suggest alternatives.
        </p>
      </div>

      {PROFILE_GROUPS.map((group) => (
        <fieldset key={group.id}>
          <legend className="font-semibold">{group.title}</legend>
          {group.note && <p className="text-sm text-muted">{group.note}</p>}
          <div className="mt-2 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2">
            {PROFILE_ITEMS.filter((p) => p.group === group.id).map((p) => {
              const on = selected.has(p.id)
              return (
                <label
                  key={p.id}
                  className={`flex min-h-12 items-start gap-2 rounded-xl border px-3 py-2 ${on ? 'border-brand bg-brand-soft' : 'border-line'}`}
                >
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={(e) => toggle(p.id, e.target.checked)}
                    className="mt-0.5 size-5 shrink-0 accent-[var(--color-brand)]"
                  />
                  <span className="min-w-0">
                    <span className="block font-medium leading-snug break-words">{p.label}</span>
                    {p.hint && <span className="block text-sm leading-snug text-muted">{p.hint}</span>}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}

      <p className="rounded-lg bg-check-bg px-3 py-2 text-[15px] text-check-ink">
        <strong>For severe allergies:</strong> product data is crowd-sourced and can be missing or out of date, and
        cross-contact isn’t always declared. Always read the full label and “may contain” statement, and follow your
        doctor’s advice.
      </p>
      {settings.vegan && (
        <p className="text-sm text-muted">Vegan also hides additive warnings that only apply to meat and dairy.</p>
      )}
      {selected.size > 0 && (
        <Button onClick={() => onChange({ ...settings, vegan: false, avoid: [] })}>Clear profile</Button>
      )}
    </Card>
  )
}
