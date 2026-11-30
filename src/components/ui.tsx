import type { ReactNode } from 'react'
import { CATEGORIES, SECTIONS } from '../data/categories'
import { BADGE_TEXT, type Badge as BadgeKind, type FlagLevel } from '../lib/assess'

const BADGE_STYLE: Record<BadgeKind, string> = {
  fine: 'bg-fine-bg text-fine-ink',
  check: 'bg-check-bg text-check-ink',
  often: 'bg-often-bg text-often-ink',
}
const BADGE_ICON: Record<BadgeKind, string> = { fine: '✓', check: '!', often: '⚠︎' }

export function Badge({ kind }: { kind: BadgeKind }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold ${BADGE_STYLE[kind]}`}>
      <span aria-hidden="true">{BADGE_ICON[kind]}</span>
      {BADGE_TEXT[kind]}
    </span>
  )
}

const LEVEL_STYLE: Record<FlagLevel, string> = {
  strong: 'bg-often-bg text-often-ink',
  pending: 'bg-often-bg text-often-ink',
  caution: 'bg-check-bg text-check-ink',
  gone: 'bg-info-bg text-info-ink',
  none: 'bg-info-bg text-info-ink',
}

export function Chip({ level, children }: { level: FlagLevel; children: ReactNode }) {
  return <span className={`inline-block rounded-md px-2 py-0.5 text-sm font-medium ${LEVEL_STYLE[level]}`}>{children}</span>
}

export function Button({
  children,
  variant = 'secondary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  const styles = {
    primary: 'bg-brand text-brand-ink font-semibold shadow-sm disabled:opacity-40',
    secondary: 'bg-card text-ink border border-line font-medium',
    ghost: 'text-brand font-medium underline-offset-2 hover:underline',
    danger: 'bg-card text-often-ink border border-line font-medium',
  }[variant]
  return (
    <button
      type="button"
      className={`min-h-11 rounded-xl px-4 py-2 text-[17px] active:scale-[0.98] transition ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function CategorySelect({
  value,
  onChange,
  label,
  className = '',
}: {
  value: string
  onChange: (id: string) => void
  label: string
  className?: string
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`min-h-11 max-w-full rounded-lg border border-line bg-card px-2 text-[16px] text-ink ${className}`}
    >
      {SECTIONS.map((section) => (
        <optgroup key={section} label={section}>
          {CATEGORIES.filter((c) => c.section === section).map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-card p-4 ${className}`}>{children}</div>
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-brand underline underline-offset-2 break-words">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}
