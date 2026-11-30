import { Button, Card } from '../components/ui'
import { removeKey } from '../lib/storage'
import type { Settings, Strictness } from '../lib/types'

const STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'District of Columbia',
  'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine',
  'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
  'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon',
  'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia',
  'Washington', 'West Virginia', 'Wisconsin', 'Wyoming',
]

const STRICTNESS: { value: Strictness; title: string; body: string }[] = [
  {
    value: 'bans',
    title: 'Only bans',
    body: 'Flag additives that are banned in at least one peer country (EU, UK, Canada, Japan, Australia/NZ), plus US bans already adopted but not yet in force.',
  },
  {
    value: 'all',
    title: 'Bans, restrictions & warning labels',
    body: 'Also flag additives that are only restricted or need a warning label abroad, such as Red 40 and Yellow 5 (EU warning label).',
  },
  {
    value: 'processed',
    title: 'Everything above + ultra-processed foods',
    body: 'Also point out foods that are often ultra-processed (NOVA group 4) and suggest less-processed swaps and products. This is about how food is made, not a ban anywhere.',
  },
]

export function SettingsScreen({
  settings,
  onChange,
  onClearAll,
}: {
  settings: Settings
  onChange: (s: Settings) => void
  onClearAll: () => void
}) {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Settings</h1>

      <Card>
        <label className="flex min-h-11 items-center justify-between gap-4">
          <span>
            <span className="block text-lg font-semibold">I’m vegan</span>
            <span className="text-muted">
              Hide warnings that only apply to meat and dairy (rBST, ractopamine, poultry washes).
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-label="I’m vegan: hide warnings that only apply to meat and dairy"
            aria-checked={settings.vegan}
            checked={settings.vegan}
            onChange={(e) => onChange({ ...settings, vegan: e.target.checked })}
            className="size-7 shrink-0 accent-[var(--color-brand)]"
          />
        </label>
      </Card>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-lg font-semibold">Strictness</legend>
        {STRICTNESS.map((o) => (
          <label
            key={o.value}
            className={`flex gap-3 rounded-2xl border bg-card p-4 ${settings.strictness === o.value ? 'border-brand ring-2 ring-brand' : 'border-line'}`}
          >
            <input
              type="radio"
              name="strictness"
              value={o.value}
              checked={settings.strictness === o.value}
              onChange={() => onChange({ ...settings, strictness: o.value })}
              className="mt-1 size-6 shrink-0 accent-[var(--color-brand)]"
            />
            <span>
              <span className="block font-semibold">{o.title}</span>
              <span className="text-muted">{o.body}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <Card>
        <label htmlFor="state" className="block text-lg font-semibold">
          Your state (optional)
        </label>
        <p className="text-muted">Highlights your state’s food additive laws in the details.</p>
        <select
          id="state"
          value={settings.state}
          onChange={(e) => onChange({ ...settings, state: e.target.value })}
          className="mt-2 min-h-11 w-full rounded-lg border border-line bg-card px-2 text-[17px]"
        >
          <option value="">Not set</option>
          {STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">Your data</h2>
        <p className="text-muted">Everything stays on this phone. Nothing is sent anywhere except product searches to Open Food Facts.</p>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              removeKey('off-cache-v1')
              alert('Product cache cleared.')
            }}
          >
            Clear product cache
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              if (confirm('Delete all saved lists and settings from this phone? This can’t be undone.')) onClearAll()
            }}
          >
            Delete all data
          </Button>
        </div>
      </Card>
    </div>
  )
}
