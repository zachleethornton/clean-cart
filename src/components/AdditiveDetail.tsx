import { bannedWhere, describeStatus, flagLevel, formatDate, inEffect, type FlagLevel } from '../lib/assess'
import type { Additive, Evidence, RegionKey, Settings } from '../lib/types'
import { Chip, ExternalLink } from './ui'

const EVIDENCE_TEXT: Record<Evidence, string> = {
  strong: 'Strong evidence',
  moderate: 'Moderate evidence',
  limited: 'Limited evidence',
  contested: 'Contested – experts disagree',
}

/** One-line headline for an additive, e.g. "Banned in EU, UK, Canada". */
export function headline(a: Additive): { level: FlagLevel; text: string } {
  const level = flagLevel(a)
  const banned = bannedWhere(a)
  if (level === 'pending') {
    const us = a.regions.US
    return { level, text: `US ban takes effect ${formatDate(us.effective!)}` }
  }
  if (level === 'gone') return { level, text: 'Now banned in the US too' }
  if (banned.length) return { level, text: `Banned in ${banned.join(', ')}` }
  const warn = (['EU', 'UK'] as RegionKey[]).filter((r) => a.regions[r].status === 'warning_label')
  if (warn.length) return { level, text: `Warning label in ${warn.join(' & ')}` }
  const restricted = (['EU', 'UK', 'CA', 'JP', 'ANZ'] as RegionKey[]).filter((r) => a.regions[r].status === 'restricted')
  if (restricted.length) return { level, text: `Restricted in ${restricted.join(', ')}` }
  return { level, text: 'Not restricted elsewhere' }
}

const REGION_ORDER: RegionKey[] = ['EU', 'UK', 'CA', 'JP', 'ANZ', 'US']
const REGION_SHORT: Record<RegionKey, string> = {
  EU: 'EU',
  UK: 'UK',
  CA: 'Canada',
  JP: 'Japan',
  ANZ: 'Australia / NZ',
  US: 'US (federal)',
}

export function AdditiveDetail({ additive: a, settings }: { additive: Additive; settings: Settings }) {
  const h = headline(a)
  const myState = settings.state
  const states = [...a.usStates].sort((x, y) => (x.state === myState ? -1 : y.state === myState ? 1 : 0))
  return (
    <details className="group rounded-xl border border-line">
      <summary className="flex min-h-12 items-center justify-between gap-3 px-3 py-2">
        <span className="flex flex-col">
          <span className="font-semibold">
            {a.name}
            {a.eNumber && <span className="font-normal text-muted"> · {a.eNumber}</span>}
          </span>
          <span className="mt-0.5">
            <Chip level={h.level}>{h.text}</Chip>
          </span>
        </span>
        <span aria-hidden="true" className="text-muted transition group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="space-y-3 border-t border-line px-3 py-3 text-[16px]">
        <p>{a.concern}</p>
        <p className="text-muted">
          <strong className="text-ink">{EVIDENCE_TEXT[a.evidence]}.</strong> {a.evidenceNote}
        </p>

        <div>
          <h4 className="mb-1 font-semibold">Where it stands</h4>
          <dl className="divide-y divide-line rounded-lg border border-line">
            {REGION_ORDER.map((r) => {
              const s = a.regions[r]
              const future = s.effective && !inEffect(s)
              return (
                <div key={r} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-2 px-2 py-2">
                  <dt className="text-muted">{REGION_SHORT[r]}</dt>
                  <dd>
                    <span className={s.status === 'banned' && !future ? 'font-semibold' : ''}>{describeStatus(s)}</span>
                    {s.note && <span className="block text-sm text-muted">{s.note}</span>}
                    {s.source && (
                      <span className="block text-sm">
                        <ExternalLink href={s.source}>Source</ExternalLink>
                      </span>
                    )}
                  </dd>
                </div>
              )
            })}
          </dl>
        </div>

        {states.length > 0 && (
          <div>
            <h4 className="mb-1 font-semibold">US state laws</h4>
            <ul className="space-y-2">
              {states.map((s) => (
                <li
                  key={s.state + s.law}
                  className={`rounded-lg px-2 py-1.5 ${s.state === myState ? 'bg-brand-soft' : ''}`}
                >
                  <span className="font-medium">{s.state}</span>
                  {s.state === myState && <span className="text-sm text-muted"> (your state)</span>}: {describeStatus(s)}
                  {s.scope && <> – {s.scope}</>}
                  <span className="block text-sm text-muted">
                    {s.law}
                    {s.note && <> · {s.note}</>}
                    {s.source && (
                      <>
                        {' '}
                        · <ExternalLink href={s.source}>Source</ExternalLink>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <p>
          <strong>What to look for:</strong> {a.shopperTip}
        </p>
        {a.kind === 'ingredient' && (
          <p className="text-sm text-muted">Label names: {a.aliases.slice(0, 6).join(', ')}{a.eNumber ? `, ${a.eNumber}` : ''}</p>
        )}

        <div>
          <h4 className="mb-1 font-semibold">Sources</h4>
          <ul className="list-disc space-y-1 pl-5 text-[15px]">
            {a.sources.map((s) => (
              <li key={s.url}>
                <ExternalLink href={s.url}>{s.title}</ExternalLink>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-sm text-muted">Last verified {formatDate(a.lastVerified)}.</p>
        </div>
        {a.uncertain && (
          <p className="rounded-lg bg-info-bg px-2 py-1.5 text-sm text-info-ink">
            <strong>Not fully verified:</strong> {a.uncertain}
          </p>
        )}
      </div>
    </details>
  )
}
