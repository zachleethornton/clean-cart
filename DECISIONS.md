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

## Product lookups (Open Food Facts)
- **Search through OFF's "Search-a-licious" service (`search.openfoodfacts.org`) instead of the classic `/api/v2/search`.** During the build the classic search often returned 503 errors, and it can't search by product name. Search-a-licious was fast, sends CORS headers, and supports `product_name:"tortilla chips" AND countries:"en:united-states"`.
- **Search by the item's own words (plus brand), not by category tag.** OFF's US category tags are thin (e.g. `en:frostings` has 0 US products), while name search gave on-topic results. If a name finds fewer than 4 products with ingredients, the app retries with the category's main keyword.
- **Two categories get an extra filter** (frosting → baking decorations, cereal → breakfast cereals). Otherwise "frosting" matches "Frosted Flakes".
- **Barcode lookups use the classic product endpoint** (`/api/v2/product/{code}`), which was reliable throughout.
- **Politeness:** one queue for all requests (≥2 s between searches, ≥0.7 s between product lookups), duplicate requests merged, a 400 ms debounce when you change categories, a 15 s timeout, and a 7-day localStorage cache (80 entries max).
- **Lookups run when you open a card, and in the background only for items that aren't "Usually fine".** That avoids firing a search for every banana and paper towel.
- **User-Agent: sent, but browsers may drop it.** Chrome and Safari don't let web pages set `User-Agent`. The classic API also gets `app_name=CleanCart` in the URL; Search-a-licious rejects unknown parameters, so it gets only the header.
- **A product counts as "clean" only if it has ingredient text and no flagged additive under your settings.** Products with no ingredient data are skipped and counted.
- **If offline or OFF is down, the card says so and keeps the category guidance.** Nothing else depends on the network.

## Interface
- **Store sections:** Produce, Bakery & Bread, Breakfast, Dairy & Alternatives, Meat/Seafood/Protein, Pantry, Sauces & Condiments, Snacks, Candy & Baking, Beverages, Frozen, Other. This roughly follows a US supermarket walk.
- **"How we read your list" sits at the top of the results** and opens by itself when something was guessed or not recognized. This avoids an extra review screen on every check.
- **Category correction uses the native picker (`<select>`).** On iPhone it opens the system wheel with one tap and is fully accessible.
- **Badge colors:** green "Usually fine", amber "Check the label", and the red-toned badge only for "Commonly contains flagged additives". Icons and text, not only color, carry the meaning.
- **Lists are saved automatically when checked.** Edits keep your check-marks and category fixes.
- **Dark mode follows the phone's setting.** All color pairs meet WCAG AA contrast.
- **Tap targets are at least 44 px**, text is 17 px, and inputs are 16 px or more (so iOS doesn't zoom).
- **US spelling throughout.**

## Barcode (stretch goal)
- **`@zxing/browser` for camera scanning, loaded only when you tap "Scan a barcode".** iPhone Safari doesn't support the built-in `BarcodeDetector`, and lazy-loading keeps the ~120 KB (gzipped) library out of the main app.
- **Manual barcode entry is always available** as a fallback.

## Ultra-processed foods (third strictness level)
- **New strictness option "Everything above + ultra-processed foods".** It includes everything in "Bans, restrictions & warning labels", then adds processing information. Additive flags and badges don't change, so the strongest warnings stay reserved for bans.
- **Processing uses the NOVA system.** It's the classification behind most ultra-processed-food research and the one Open Food Facts computes for each product.
- **Shown as a separate blue "Often / Sometimes ultra-processed" tag, not a red badge.** It describes how food is made, the evidence is mostly observational, and no peer country bans it.
- **Each food category has a typical processing level and a "Less-processed swap" tip.** Levels are set conservatively from typical US products.
- **Product processing levels prefer Open Food Facts' NOVA group.** When it's missing, we estimate from the ingredient list using NOVA's ultra-processing markers (industrial ingredients such as maltodextrin and protein isolates, plus "cosmetic" additives: flavorings, colors, emulsifiers, sweeteners, thickeners). The app labels these "our estimate" and lists the markers it found.
- **Conservative marker list.** Lecithin, pectin, citric acid, and annatto don't count, so jam, chocolate, and cheddar aren't labeled ultra-processed just for those.
- **Less-processed product picks:** if popular matches include fewer than 3 products at NOVA 1–3, the app runs one extra search filtered to `nova_group:[1 TO 3]`. This happens only in this mode.
- **The About screen explains NOVA, its limits (it judges processing, not nutrition), the strength of the evidence, and US policy status.** The federal definition isn't final as of Nov 2026; California's AB 1264 covers school meals.

## Allergen & diet profile
- **One "My profile" card at the top of Settings** with four groups: Diet (vegan, vegetarian, gluten-free), the 9 US major allergens, specific tree nuts (the 9 nut types on FDA's 2025 list), and other allergens (coconut, mollusks, mustard, celery, lupin, sulfites, corn).
- **The existing "I'm vegan" switch became the Vegan profile option.** It's still stored as `vegan`, so saved settings keep working, and it still hides meat and dairy farm-practice warnings. Vegetarian hides only the meat ones (ractopamine, poultry washes) and keeps rBST.
- **Coconut is a separate option, not a tree nut.** FDA's January 2025 guidance (Edition 5) removed coconut and several rare nuts from its tree-nut list, so "Contains: tree nuts" lines no longer mention coconut.
- **Three result levels: Contains / May contain / Check.** "Contains" means it was found in the ingredients or the product's allergen tags. "May contain" comes from cross-contact statements or Open Food Facts trace tags. "Check" covers ingredients that are often a problem but not always: plain oats for gluten-free, a generic "nuts" tag for one specific nut, OFF's "gluten" tag for wheat (it could be barley), and vitamin D3 for vegans.
- **A product with no ingredient or allergen data never counts as "fits your profile".** Missing data isn't proof of absence.
- **Near-miss words are excluded before matching** ("peanut butter", "coconut milk", "cocoa butter" for milk; "buckwheat", "rice flour" for wheat; "nutmeg", "water chestnut" for tree nuts; any "X-free" claim). A unit test covers each one.
- **Open Food Facts' own analysis is trusted when it's positive** (vegan/vegetarian analysis tags, the `en:no-gluten` label). Our ingredient-text check covers everything else.
- **Alternatives come at two levels.** Each food has profile-specific swap advice (e.g. bread + gluten-free → "certified gluten-free bread, or corn tortillas"). Products also get a "Fits your profile" list: if fewer than 3 popular matches fit, the app runs one extra search that excludes the profile's allergens (`NOT allergens:… AND NOT traces:…`, vegan analysis tags) and then re-checks every result itself.
- **Chip colors:** red-toned "Usually has: …" for foods where the allergen is typical, amber "Can have: …" otherwise. Allergen conflicts are a real safety issue for the user, so they get the strong color.
- **Every allergen view repeats that this is crowd-sourced data and not a safety guarantee.** US "may contain" statements are voluntary, so a missing one isn't proof of absence.
- **"Take a picture of the barcode" is the main scan button.** Live scanning wasn't working on your iPhone. The photo button uses the phone's own camera app (a file input with `capture`), which works on every iPhone, including the home-screen app. "Choose a photo" opens the photo library, and live scan stays available as a secondary button.
- **Photo decoding tries several variants** (a few sizes, upright and sideways, and a center crop) because phone photos are 12+ megapixels and often rotated. In tests it read sideways, small, tilted, and blurred barcodes in under a second.
