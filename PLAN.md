# Clean Cart: plan

## Architecture
- Static PWA: Vite + React + TypeScript + Tailwind CSS 4. No backend, no accounts.
- `vite-plugin-pwa` (Workbox) precaches the app shell and the knowledge base, so parsing,
  category matching, and additive guidance all work offline.
- Open Food Facts (OFF) is called directly from the browser (it sends CORS headers).
  Responses are cached in localStorage; requests go through a single rate-limited queue.
- State lives in localStorage: saved lists, settings, and the OFF cache.

## Data model (src/data, src/lib/types.ts)
- `additives.json`: one entry per additive or farm practice. Region statuses for EU, UK,
  Canada, Japan, Australia/NZ and US federal, plus a list of US state laws. Each status has
  a category (banned / restricted / warning label / allowed / not used / unclear), an
  effective date, a note, and a source. Also includes aliases, E/INS numbers, concern
  summary, evidence strength, food categories, an animal-only flag, sources, and a
  last-verified date.
- `myths.json`: things often called "banned in Europe" that don't meet the bar, with the reason.
- `categories.ts`: food categories → store section, keywords/synonyms, OFF category tag,
  plain-English tips and "cleaner pick" guidance.

## Core logic (src/lib)
- `parser.ts`: messy Notes text → `{raw, name, qty, note, categoryId}` items.
- `matcher.ts`: ingredient text + OFF additive tags → matched additives (alias and E-number aware).
- `assess.ts`: settings + category → badge level and relevant additives.
- `off.ts`: OFF client (queue, cache, timeouts, offline fallback).

## Screens
1. Check (paste box, Paste from clipboard, Check my list)
2. Review (how each line was read; tap to change category)
3. Results (checklist grouped by store section, expandable item cards)
4. Lists (saved lists: rename, re-run, delete)
5. Settings (vegan filter, strictness)
6. About the data (methodology, categories, disclaimer, myths, sources)
7. Stretch: barcode scan / lookup

## Milestones (one git commit each)
1. Scaffold + plan + decisions
2. Knowledge base + matcher + tests
3. Parser + categories + tests
4. UI screens with local storage
5. Open Food Facts integration
6. PWA/offline polish, mobile check, deploy workflow
7. Stretch: barcode
