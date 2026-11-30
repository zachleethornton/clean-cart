import { AdditiveDetail } from '../components/AdditiveDetail'
import { Card, ExternalLink } from '../components/ui'
import { flagLevel, formatDate } from '../lib/assess'
import { KB, MYTHS } from '../lib/kb'
import type { Settings } from '../lib/types'

const LAST_VERIFIED = KB.map((a) => a.lastVerified).sort().slice(-1)[0]

export function AboutScreen({ settings }: { settings: Settings }) {
  const order = { strong: 0, pending: 1, caution: 2, gone: 3, none: 4 }
  const sorted = [...KB].sort((a, b) => order[flagLevel(a)] - order[flagLevel(b)] || a.name.localeCompare(b.name))
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">About the data</h1>

      <Card className="border-check-ink/30 bg-check-bg text-check-ink">
        <h2 className="text-lg font-semibold">Please read</h2>
        <p>
          This app is informational only and is <strong>not medical advice</strong>. Regulations change, products are
          reformulated, and our data can be wrong. <strong>The label on the package is the final word.</strong>
        </p>
      </Card>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">What we flag</h2>
        <p>
          Additives and farm practices that are <strong>banned or restricted in at least one peer country</strong> –
          the EU, UK, Canada, Japan, or Australia/New Zealand – but still allowed in US groceries. Viral “banned in
          Europe” lists are often exaggerated or out of date, so each entry was checked against regulators, legislation,
          or official guidance. The knowledge base was last verified on {formatDate(LAST_VERIFIED)}.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">What the categories mean</h2>
        <dl className="space-y-2">
          <div>
            <dt className="font-semibold">Banned</dt>
            <dd className="text-muted">
              Not permitted in food. In the EU, UK, and Australia/NZ only listed additives are allowed, so “banned” often
              means “never approved”.
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Restricted</dt>
            <dd className="text-muted">Allowed only in a few specific foods (e.g. Red 3 only in cocktail cherries in the EU).</dd>
          </div>
          <div>
            <dt className="font-semibold">Warning label required</dt>
            <dd className="text-muted">
              Allowed, but the package must carry a warning. <strong>A warning label is not a ban.</strong>
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Allowed</dt>
            <dd className="text-muted">Permitted, with normal limits on how much can be used.</dd>
          </div>
          <div>
            <dt className="font-semibold">Not verified</dt>
            <dd className="text-muted">We couldn’t confirm the current rule from a reliable source, so we don’t guess.</dd>
          </div>
        </dl>
        <p>
          Dates matter: a ban that has been adopted but isn’t in force yet is shown as “takes effect” with its date.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">How the badges work</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Commonly contains flagged additives</strong> – an additive that is banned in a peer country (or already
            being banned in the US) is common in this kind of food.
          </li>
          <li>
            <strong>Check the label</strong> – some products in this category use a flagged additive.
          </li>
          <li>
            <strong>Usually fine</strong> – nothing on our list is typical here.
          </li>
        </ul>
        <p className="text-muted">
          Strength-of-evidence notes describe how solid the health concern is – many bans are precautionary rather than
          based on proven harm in people, and we say so.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Limits</h2>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>Category badges describe typical products, not the one in your hand.</li>
          <li>
            Product results come from <ExternalLink href="https://world.openfoodfacts.org">Open Food Facts</ExternalLink>, a
            crowd-sourced database. Entries can be missing, misspelled, or out of date.
          </li>
          <li>Farm practices (rBST, ractopamine, poultry washes) never appear in ingredient lists; look for package claims.</li>
          <li>US state laws are shown for context; several are being challenged in court.</li>
          <li>We cover five peer regions; other countries have their own rules.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Allergens & diets (your profile)</h2>
        <p>
          In Settings you can choose diets (vegan, vegetarian, gluten-free) and allergens, including the 9 major US
          allergens, specific tree nuts, and others like coconut, mustard, sesame, sulfites, and corn. The app then
          marks foods that usually contain them, suggests alternatives, and checks products from Open Food Facts.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>
            <strong className="text-ink">Contains</strong> – found in the ingredient list or the product’s allergen info.
          </li>
          <li>
            <strong className="text-ink">May contain</strong> – listed in a “may contain” or shared-facility statement.
          </li>
          <li>
            <strong className="text-ink">Check</strong> – an ingredient that often is a problem but isn’t always (plain oats
            for gluten-free, “tree nuts” without the type, vitamin D3 for vegans).
          </li>
          <li>Products with no ingredient or allergen info are never shown as fitting your profile.</li>
        </ul>
        <p className="rounded-lg bg-check-bg px-3 py-2 text-check-ink">
          <strong>Not a safety guarantee.</strong> Open Food Facts is crowd-sourced, recipes change, and “may contain”
          statements are voluntary in the US. If you have a severe allergy, read every label and follow your doctor’s
          advice.
        </p>
        <p className="text-muted">
          US labels must declare 9 major allergens (milk, eggs, fish, crustacean shellfish, tree nuts, peanuts, wheat,
          soy, sesame). Since FDA’s January 2025 guidance, coconut is no longer treated as a tree nut for labeling, so
          it’s a separate option here.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-[15px]">
          <li>
            <ExternalLink href="https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies">
              FDA – Food allergies
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.fda.gov/food/food-allergensgluten-free-guidance-documents-regulatory-information/frequently-asked-questions-food-allergen-labeling-guidance-industry">
              FDA – Food allergen labeling FAQ (2025 tree-nut list)
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/gluten-free-labeling-foods">
              FDA – “Gluten-free” labeling (under 20 ppm)
            </ExternalLink>
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Ultra-processed foods (optional strictness)</h2>
        <p>
          If you choose <strong>“Everything above + ultra-processed foods”</strong> in Settings, the app also points out
          foods that are often <strong>ultra-processed</strong> and suggests less-processed swaps. This is a different
          kind of flag: it’s about <em>how</em> a food is made, and no peer country bans ultra-processed food.
        </p>
        <p>
          We use the <strong>NOVA</strong> system, the one used in most research: 1 = minimally processed, 2 = culinary
          ingredients (oil, sugar, salt), 3 = processed (e.g. cheese, canned beans, simple bread), 4 = ultra-processed –
          industrial formulations with ingredients rarely used at home (high-fructose corn syrup, protein isolates,
          maltodextrin) or “cosmetic” additives (flavorings, colors, emulsifiers, sweeteners, thickeners).
        </p>
        <p>
          <strong>Evidence: moderate, mostly observational.</strong> Large studies consistently link diets high in
          ultra-processed food to higher risk of heart disease deaths, type 2 diabetes, and common mental disorders, but
          those studies show association, not proof of cause. One small controlled trial found people ate about 500 more
          calories a day on an ultra-processed diet.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>
            NOVA judges processing, not nutrition: a whole-grain bread with one emulsifier counts as ultra-processed, while
            a very salty canned soup may not.
          </li>
          <li>
            Product levels come from Open Food Facts’ NOVA group when available; otherwise we estimate from the ingredient
            list and say “our estimate”.
          </li>
          <li>
            In the US, HHS and USDA sent a proposed federal definition for final review in August 2026; it isn’t final, and
            it’s described as a research tool, not a rule. California’s AB 1264 (2025) defines ultra-processed foods for
            school meals, with phase-outs starting by July 2029.
          </li>
        </ul>
        <ul className="list-disc space-y-1 pl-5 text-[15px]">
          <li>
            <ExternalLink href="https://openknowledge.fao.org/handle/20.500.14283/ca5644en">
              FAO (2019) – Ultra-processed foods, diet quality, and health using the NOVA classification
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://www.bmj.com/content/384/bmj-2023-077310">
              BMJ (2024) – Umbrella review of ultra-processed food and health outcomes
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://doi.org/10.1016/j.cmet.2019.05.008">
              Cell Metabolism (2019) – Controlled feeding trial of ultra-processed diets
            </ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://world.openfoodfacts.org/nova">Open Food Facts – NOVA groups</ExternalLink>
          </li>
          <li>
            <ExternalLink href="https://legiscan.com/CA/text/AB1264/2025">California AB 1264 (2025)</ExternalLink>
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Commonly claimed, but not supported</h2>
        <p className="text-muted">We looked at these and decided not to flag them.</p>
        <ul className="space-y-2">
          {MYTHS.map((m) => (
            <li key={m.name}>
              <Card>
                <p className="font-semibold">{m.name}</p>
                <p className="text-muted">Claim: “{m.claim}”</p>
                <p className="mt-1">{m.reality}</p>
                <p className="mt-1 text-sm">
                  <ExternalLink href={m.source.url}>{m.source.title}</ExternalLink>
                </p>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Everything we track</h2>
        <div className="space-y-2">
          {sorted.map((a) => (
            <AdditiveDetail key={a.id} additive={a} settings={settings} />
          ))}
        </div>
      </section>

      <p className="pb-4 text-sm text-muted">
        Product data © Open Food Facts contributors, available under the Open Database License (ODbL).
      </p>
    </div>
  )
}
