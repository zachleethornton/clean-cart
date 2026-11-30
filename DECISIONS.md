# Decisions

Each line: the decision, then the reason.

## Platform & stack
- **Kept your stack: Vite + React + TypeScript PWA, Tailwind CSS 4.** No reason to change it, and it all works as a free static site.
- **App name "Clean Cart".** Short enough for an iPhone home-screen label.
- **`vite-plugin-pwa` (Workbox) for offline.** It precaches the app and the knowledge base, so everything except live product lookups works with no signal.
- **localStorage, not IndexedDB.** Lists, settings, and cached lookups are small (well under 1 MB), and localStorage is simpler and works the same everywhere.
- **Deploy to GitHub Pages using a GitHub Actions workflow.** It's free, it rebuilds whenever you push, and you need GitHub anyway to keep the code.
- **`BASE_PATH` env var for the site's sub-path.** GitHub Pages serves the site from `/<repo-name>/`; the workflow sets this automatically.
- **Accepted 4 "moderate" npm audit warnings.** They come from build-only tools (Workbox's file globbing) and never ship to your phone. The only "fix" is downgrading the PWA plugin.

## Knowledge base
- **The bar for a flag is the regulatory status in peer countries (EU, UK, Canada, Japan, Australia/NZ), not US state laws or viral lists.** You asked about things restricted elsewhere; state laws are shown as context.
- **Five status categories: Banned / Restricted / Warning label required / Allowed / Not verified.** "Not verified" is shown honestly instead of guessing, and a warning label is never described as a ban (a unit test enforces this wording).
- **"Banned" covers "not authorised" in positive-list systems (EU, UK, Australia/NZ).** In those systems anything not on the list is prohibited in practice; the per-region note says which it is.
- **Effective dates are stored and compared to today.** "Ban adopted, takes effect Jan 15, 2027" is displayed differently from a ban already in force, and the app updates itself as dates pass.
- **Flag levels:** *strong* = banned in a peer country and still allowed in the US; *pending* = the US has adopted a ban not yet in force (Red 3); *caution* = only restricted or warning label abroad; *gone* = already banned in the US (BVO). Separating them keeps strong warnings rare.
- **"Bans only" strictness still shows US bans that are adopted but not yet in force (Red 3).** It is literally a ban, and the product may still be on shelves.
- **Dropped BHA, BHT, TBHQ, Blue 1/2, aspartame, HFCS, and carrageenan as flags, and listed them in "Commonly claimed but not supported" on the About screen.** Each is permitted in the EU and other peer regions; we explain why instead of silently ignoring them.
- **Added Green 3 (Fast Green FCF) and Citrus Red 2.** Both are not authorised in the EU and are still allowed in the US.
- **Kept BVO even though the US banned it.** It appears in older product data and in viral lists, so the app explains it is gone rather than flagging it.
- **Farm practices (rBST, ractopamine, poultry washes) are a separate "kind" marked animal-only.** They never appear in ingredient lists, so the app gives label-claim tips (Organic, "rBST-free", air-chilled) instead, and the vegan filter hides them.
- **Food-category prevalence is "common" or "sometimes", set conservatively.** The top badge ("Commonly contains flagged additives") needs a *common* additive that is *banned* somewhere; dyes that only need a warning label can trigger "Check the label" at most.
- **Removed titanium dioxide from plant milks.** I had no evidence it's used there (caught by a unit test).

## Matching
- **Normalize label text before matching** (FD&C / No. / # / E-number spacing / accents), then whole-word regexes. "FD&C Red No. 40 Lake", "Red #40", "E129", and "allura red" all match; "Red 400" and "unbromated" don't.
- **Negated claims are ignored** ("no rBST", "titanium dioxide free", "not treated with rBST"), so a label claim doesn't trigger a flag.
- **Open Food Facts additive tags (e.g. `en:e171`) are used too.** That covers products whose ingredient text is in another language or poorly transcribed.
