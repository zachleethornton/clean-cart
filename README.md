# Clean Cart

Paste your grocery list from the Notes app and see, for each item, which additives to watch for:
the ones banned or restricted in the EU, UK, Canada, Japan, or Australia/NZ but still allowed in US
stores. You also get cleaner options and real products from Open Food Facts.

- Diet & allergen profile (vegan, vegetarian, gluten-free, the 9 major allergens, specific tree nuts, and more) with alternatives (Settings → My profile)
- Optional "ultra-processed foods" mode with less-processed swaps (Settings → Strictness)
- Works offline for the core checks (installable on iPhone via **Add to Home Screen**)
- No accounts and no server; lists and settings stay on your phone
- Data and sources: `src/data/additives.json` · decisions: [DECISIONS.md](DECISIONS.md) · plan: [PLAN.md](PLAN.md)

Informational only, not medical advice. The label on the package is the final word.

---

## Run it on your computer

You need **Node.js 20 or newer** (download the "LTS" version from https://nodejs.org).

Open a terminal in this folder and run:

```
npm install
npm run dev
```

Then open http://localhost:5173 in your browser. Press `Ctrl+C` in the terminal to stop it.

Other commands:

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests (parser, matcher, knowledge base) |
| `npm run build` | Builds the production site into `dist/` |
| `npm run preview` | Serves the built site at http://localhost:4173 (to test offline mode) |

---

## Put it online (free, GitHub Pages)

You only do steps 1–5 once. After that, every change you push goes live in about a minute.

1. **Make a GitHub account** at https://github.com/signup (free).
2. **Create an empty repository**: click **+** (top right) → **New repository**.
   Name it `clean-cart`, leave it **Public** (free Pages needs public, or a paid plan for private),
   and **don't** add a README or license. Click **Create repository**.
3. **Upload the code.** In a terminal in this folder, run these, replacing `YOUR-USERNAME`:
   ```
   git remote add origin https://github.com/YOUR-USERNAME/clean-cart.git
   git push -u origin main
   ```
   If it asks you to sign in, a browser window opens. Approve it there.
4. **Turn on Pages**: on the repository page go to **Settings** → **Pages** → under
   **Build and deployment**, set **Source** to **GitHub Actions**.
5. **Wait for the build**: open the **Actions** tab and wait for "Deploy to GitHub Pages" to show a
   green check (about 1–2 minutes). If it was already red from step 3, click it → **Re-run all jobs**.

Your app is now at **https://YOUR-USERNAME.github.io/clean-cart/**

To publish changes later: commit them, then run `git push`.

---

## Install it on your iPhone

1. Open **Safari** (it has to be Safari) and go to `https://YOUR-USERNAME.github.io/clean-cart/`.
2. Tap the **Share** button (square with an up arrow).
3. Scroll down and tap **Add to Home Screen** → **Add**.
4. Open **Clean Cart** from your home screen once while you have signal, so it can save itself for offline use.

To use it: copy your list in Notes (tap and hold → **Select All** → **Copy**), open Clean Cart, and tap
**Paste from clipboard** → **Check my list**.

Barcode scanning asks for camera permission the first time. If you said no by accident, go to iPhone
**Settings → Apps → Safari → Camera** (or **Settings → Safari → Camera** on older iOS) and allow it.

**Updates:** the app updates itself the next time you open it with signal after you've pushed changes.

---

## Updating the additive data

Everything lives in `src/data/additives.json`. Each entry has per-region statuses with effective dates,
sources, and a `lastVerified` date. Run `npm test` after editing; the tests check that every entry has
sources, valid regions, and known food categories.
