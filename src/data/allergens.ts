/**
 * Diets and allergens a user can add to their profile.
 *
 * Major US allergens follow FALCPA + the FASTER Act (the "big 9"). Tree nuts follow FDA's
 * January 2025 guidance (Edition 5), which removed coconut and several rarer nuts from the
 * tree-nut list; coconut is offered separately. "Other" items are allergens regulated in
 * other countries (e.g. the EU's 14) or common sensitivities; US labels don't have to
 * call them out in a "Contains" statement, but they must still appear in the ingredient list.
 */

export type ProfileGroup = 'diet' | 'major' | 'tree-nut' | 'other'

export interface ProfileItem {
  id: string
  label: string
  group: ProfileGroup
  /** What the food contains when it conflicts, if different from the label ("Gluten" for "Gluten-free"). */
  conflict?: string
  /** Short hint shown under the checkbox. */
  hint?: string
  /** Open Food Facts allergen tags that mean "contains" (and, in traces, "may contain"). */
  offTags?: string[]
  /** If OFF only has a broader tag (e.g. en:nuts for a specific nut), that tag alone means "unclear". */
  broadTags?: string[]
  /** Ingredient words that mean "contains" (matched as whole words after normalization). */
  keywords: string[]
  /** Ingredient words that mean "check" (often but not always a problem), e.g. oats for gluten. */
  unclearKeywords?: string[]
  /** Phrases containing a keyword that are NOT this allergen ("coconut milk", "peanut butter" for milk…). */
  exclude?: string[]
  /** Food categories where it's usually present / sometimes present. */
  often: string[]
  sometimes: string[]
  /** General "what to buy instead" advice. */
  swap: string
  /** Category-specific alternatives. */
  categorySwaps?: Record<string, string>
}

const NON_DAIRY_EXCLUDES = [
  'coconut milk', 'almond milk', 'oat milk', 'oatmilk', 'soy milk', 'soymilk', 'rice milk', 'cashew milk', 'pea milk',
  'hemp milk', 'milk thistle', 'peanut butter', 'nut butter', 'almond butter', 'cashew butter', 'sunflower butter',
  'seed butter', 'cocoa butter', 'shea butter', 'apple butter', 'coconut cream', 'cream of tartar', 'dairy free cheese',
  'vegan cheese', 'vegan butter', 'plant butter', 'non dairy', 'dairy free', 'coconut yogurt', 'oat yogurt',
  'almond yogurt', 'soy yogurt', 'milk chocolate flavor',
]

const SPECIFIC_NUTS: { id: string; label: string; keywords: string[]; hint?: string }[] = [
  { id: 'almond', label: 'Almond', keywords: ['almond', 'almonds', 'almond flour', 'almond milk', 'almond butter', 'marzipan', 'amaretto', 'frangipane'] },
  { id: 'brazil-nut', label: 'Brazil nut', keywords: ['brazil nut', 'brazil nuts'] },
  { id: 'cashew', label: 'Cashew', keywords: ['cashew', 'cashews', 'cashew milk', 'cashew butter'] },
  { id: 'hazelnut', label: 'Hazelnut (filbert)', keywords: ['hazelnut', 'hazelnuts', 'filbert', 'filberts', 'gianduja', 'nutella'] },
  { id: 'macadamia', label: 'Macadamia', keywords: ['macadamia', 'macadamias', 'macadamia nut', 'macadamia nuts'] },
  { id: 'pecan', label: 'Pecan', keywords: ['pecan', 'pecans'] },
  { id: 'pine-nut', label: 'Pine nut', keywords: ['pine nut', 'pine nuts', 'pignoli', 'pinon', 'pinyon', 'pesto'] },
  { id: 'pistachio', label: 'Pistachio', keywords: ['pistachio', 'pistachios'] },
  { id: 'walnut', label: 'Walnut', hint: 'English, black & heartnut', keywords: ['walnut', 'walnuts', 'black walnut', 'heartnut'] },
]
const ALL_NUT_WORDS = SPECIFIC_NUTS.flatMap((n) => n.keywords)

const NUT_OFTEN = ['candy', 'baked-goods', 'snacks', 'spreads']
const NUT_SOMETIMES = ['cereal', 'ice-cream', 'dairy-alt', 'frosting', 'dessert-mix', 'condiments', 'dressing', 'plant-protein', 'bread', 'flour']

const ANIMAL_MEAT = ['beef', 'pork', 'chicken', 'turkey', 'lamb', 'veal', 'bacon', 'ham', 'pepperoni', 'salami', 'sausage', 'lard', 'tallow', 'suet', 'gelatin', 'gelatine', 'beef broth', 'chicken broth', 'chicken fat', 'beef fat', 'pork fat', 'anchovy', 'anchovies', 'fish', 'fish sauce', 'fish oil', 'shrimp', 'crab', 'lobster', 'oyster sauce', 'carmine', 'cochineal', 'isinglass', 'collagen', 'bone broth', 'bone char', 'animal rennet']

export const PROFILE_ITEMS: ProfileItem[] = [
  // ---------- diets ----------
  {
    id: 'vegan', label: 'Vegan', conflict: 'Animal products', group: 'diet', hint: 'No animal products',
    keywords: [...ANIMAL_MEAT, 'milk', 'whey', 'casein', 'caseinate', 'butter', 'cream', 'cheese', 'yogurt', 'lactose', 'ghee', 'buttermilk', 'milkfat', 'milk fat', 'nonfat dry milk', 'egg', 'eggs', 'egg white', 'egg yolk', 'albumen', 'honey', 'beeswax', 'shellac', 'confectioners glaze', 'lanolin'],
    unclearKeywords: ['vitamin d3', 'l cysteine', 'rennet'],
    exclude: NON_DAIRY_EXCLUDES,
    often: ['dairy-milk', 'cheese', 'yogurt', 'butter', 'eggs', 'ice-cream', 'beef', 'pork', 'poultry', 'deli-meat', 'seafood', 'coffee-creamer', 'baked-goods', 'frosting'],
    sometimes: ['bread', 'cereal', 'candy', 'gum', 'snacks', 'chips', 'boxed-meals', 'canned', 'dressing', 'condiments', 'dessert-mix', 'frozen-meals', 'tortillas', 'cherries', 'juice', 'spreads'],
    swap: 'Look for "certified vegan" or "plant-based" on the package. Watch for gelatin (candy, marshmallows), carmine (red color from insects), shellac/confectioner\'s glaze (shiny candy), honey, and whey or milk powder in snacks.',
    categorySwaps: {
      'dairy-milk': 'Oat, soy, pea, or almond milk.',
      cheese: 'Cashew- or oat-based cheeses, or nutritional yeast for a cheesy flavor.',
      butter: 'Plant butter or olive oil.',
      yogurt: 'Soy, oat, coconut, or almond yogurt.',
      eggs: 'Tofu scramble, chickpea-flour omelets, or a liquid plant-based egg; for baking, flax "eggs".',
      'ice-cream': 'Oat-, coconut-, or almond-based frozen desserts, or sorbet.',
      candy: 'Dark chocolate without milk; gummies made with pectin instead of gelatin.',
      'deli-meat': 'Baked tofu, tempeh bacon, or plant-based deli slices.',
      poultry: 'Tofu, tempeh, seitan, or chickpeas.',
      beef: 'Lentils, beans, tempeh, or a plant-based burger.',
      'coffee-creamer': 'Oat or soy creamer.',
    },
  },
  {
    id: 'vegetarian', label: 'Vegetarian', conflict: 'Meat, fish or gelatin', group: 'diet', hint: 'No meat, fish, or gelatin',
    keywords: ANIMAL_MEAT,
    unclearKeywords: ['rennet'],
    often: ['beef', 'pork', 'poultry', 'deli-meat', 'seafood'],
    sometimes: ['candy', 'canned', 'frozen-meals', 'boxed-meals', 'condiments', 'dressing', 'cheese', 'yogurt', 'dessert-mix', 'cherries'],
    swap: 'Watch for gelatin (gummies, marshmallows, some yogurts), animal rennet in cheese, anchovies in Worcestershire and Caesar dressing, carmine in red foods, and chicken or beef broth in soups.',
    categorySwaps: {
      poultry: 'Tofu, tempeh, seitan, or plant-based nuggets.',
      beef: 'Lentils, beans, or a veggie burger.',
      'deli-meat': 'Plant-based deli slices or baked tofu.',
      candy: 'Gummies made with pectin.',
      cheese: 'Cheeses made with "microbial" or "vegetable" rennet.',
    },
  },
  {
    id: 'gluten', label: 'Gluten-free', conflict: 'Gluten', group: 'diet', hint: 'Wheat, barley, rye, malt',
    offTags: ['en:gluten'],
    keywords: ['wheat', 'wheat flour', 'enriched flour', 'enriched wheat flour', 'bleached flour', 'unbleached flour', 'all purpose flour', 'semolina', 'durum', 'spelt', 'farina', 'farro', 'bulgur', 'couscous', 'seitan', 'graham', 'einkorn', 'emmer', 'kamut', 'triticale', 'barley', 'barley malt', 'rye', 'malt', 'malt extract', 'malted barley', 'malt vinegar', 'malt syrup', 'malted milk', 'brewers yeast', 'wheat starch', 'wheat gluten', 'vital wheat gluten', 'gluten'],
    unclearKeywords: ['oats', 'oat', 'oat flour', 'rolled oats', 'flour', 'modified food starch', 'soy sauce'],
    exclude: ['gluten free', 'gluten free oats', 'certified gluten free oats', 'buckwheat flour', 'sorghum flour', 'potato flour', 'quinoa flour', 'teff flour', 'millet flour', 'bean flour', 'buckwheat', 'rice flour', 'almond flour', 'coconut flour', 'corn flour', 'chickpea flour', 'tapioca flour', 'cassava flour', 'oat flour gluten free'],
    often: ['bread', 'tortillas', 'baked-goods', 'cereal', 'grains', 'boxed-meals', 'frozen-meals', 'snacks', 'dessert-mix', 'flour', 'plant-protein'],
    sometimes: ['candy', 'canned', 'condiments', 'dressing', 'deli-meat', 'poultry', 'ice-cream', 'chips', 'soda', 'spreads'],
    swap: 'Look for a "Certified Gluten-Free" seal (under 20 ppm gluten, the FDA limit for a "gluten-free" claim). Oats are only safe if labeled gluten-free. Watch for malt, barley, and wheat-based soy sauce.',
    categorySwaps: {
      bread: 'Certified gluten-free bread, or corn tortillas.',
      tortillas: 'Corn tortillas (check the label for wheat).',
      grains: 'Rice, quinoa, or pasta made from rice, corn, chickpeas, or lentils.',
      cereal: 'Cereals labeled gluten-free (rice, corn, or certified-GF oats).',
      'baked-goods': 'Bakery items labeled gluten-free, or bake with a GF flour blend.',
      'boxed-meals': 'Gluten-free mac and cheese made with rice or corn pasta.',
      condiments: 'Tamari or coconut aminos instead of regular soy sauce.',
      flour: 'Gluten-free flour blends, rice, almond, or oat flour labeled gluten-free.',
    },
  },

  // ---------- the "big 9" (FDA major food allergens) ----------
  {
    id: 'milk', label: 'Milk / dairy', group: 'major',
    offTags: ['en:milk'],
    keywords: ['milk', 'whole milk', 'skim milk', 'nonfat milk', 'nonfat dry milk', 'milk powder', 'whey', 'whey protein', 'casein', 'caseinate', 'sodium caseinate', 'butter', 'butterfat', 'cream', 'cheese', 'yogurt', 'lactose', 'ghee', 'buttermilk', 'milkfat', 'milk fat', 'curds', 'lactalbumin', 'milk protein', 'sour cream', 'half and half'],
    exclude: NON_DAIRY_EXCLUDES,
    often: ['dairy-milk', 'cheese', 'yogurt', 'butter', 'ice-cream', 'coffee-creamer', 'baked-goods', 'frosting', 'boxed-meals', 'candy', 'dessert-mix'],
    sometimes: ['bread', 'cereal', 'snacks', 'chips', 'frozen-meals', 'deli-meat', 'canned', 'dressing', 'condiments', 'salsa', 'plant-protein', 'tortillas'],
    swap: 'Look for "dairy-free" or "certified vegan". "Non-dairy" alone isn\'t enough: it can still contain casein. Watch for whey and milk powder in snacks and breads.',
    categorySwaps: {
      'dairy-milk': 'Oat, soy, pea, rice, or (if nuts are OK) almond milk.',
      cheese: 'Dairy-free cheeses (check for nuts if that matters to you).',
      butter: 'Plant butter or oil.',
      yogurt: 'Soy, oat, or coconut yogurt.',
      'ice-cream': 'Sorbet or oat- or coconut-based frozen desserts.',
      'coffee-creamer': 'Oat or soy creamer.',
      chips: 'Plain salted chips; cheese and ranch flavors usually contain milk.',
    },
  },
  {
    id: 'egg', label: 'Eggs', group: 'major',
    offTags: ['en:eggs'],
    keywords: ['egg', 'eggs', 'egg white', 'egg whites', 'egg yolk', 'egg yolks', 'whole egg', 'dried egg', 'albumen', 'ovalbumin', 'mayonnaise', 'meringue', 'lysozyme', 'eggnog'],
    exclude: ['egg free', 'eggless', 'vegan egg', 'plant based egg', 'just egg', 'vegan mayo', 'vegan mayonnaise'],
    often: ['eggs', 'baked-goods', 'dessert-mix', 'frosting'],
    sometimes: ['bread', 'grains', 'dressing', 'condiments', 'ice-cream', 'frozen-meals', 'candy', 'cereal', 'boxed-meals', 'poultry'],
    swap: 'Look for "egg-free" or "vegan". Watch for egg in fresh pasta, mayo-based dressings, glazed breads, and marshmallow or meringue.',
    categorySwaps: {
      eggs: 'Tofu scramble, chickpea-flour omelets, or a plant-based liquid egg.',
      condiments: 'Vegan mayo.',
      dressing: 'Vinaigrettes or vegan ranch.',
      grains: 'Dried pasta (usually egg-free); fresh pasta and egg noodles contain egg.',
    },
  },
  {
    id: 'fish', label: 'Fish', group: 'major',
    offTags: ['en:fish'],
    keywords: ['fish', 'anchovy', 'anchovies', 'salmon', 'tuna', 'cod', 'pollock', 'tilapia', 'sardine', 'sardines', 'haddock', 'halibut', 'trout', 'catfish', 'mackerel', 'fish sauce', 'fish oil', 'fish gelatin', 'surimi', 'bonito', 'dashi'],
    exclude: ['shellfish'],
    often: ['seafood'],
    sometimes: ['dressing', 'condiments', 'canned', 'frozen-meals', 'boxed-meals'],
    swap: 'Watch for anchovies in Caesar dressing and Worcestershire sauce, fish sauce in Asian sauces, and fish oil in "omega-3" products.',
    categorySwaps: { dressing: 'Vinaigrettes or vegan Caesar.', condiments: 'Worcestershire sauce labeled vegan.' },
  },
  {
    id: 'shellfish', label: 'Shellfish (crustacean)', group: 'major', hint: 'Shrimp, crab, lobster',
    offTags: ['en:crustaceans'],
    keywords: ['shrimp', 'crab', 'lobster', 'prawn', 'prawns', 'crayfish', 'crawfish', 'krill', 'langoustine', 'shellfish'],
    often: ['seafood'],
    sometimes: ['frozen-meals', 'canned', 'condiments', 'snacks'],
    swap: 'Watch for shrimp paste in Asian sauces and "seafood flavor" in snacks and instant noodles.',
  },
  {
    id: 'tree-nuts', label: 'Tree nuts (all)', group: 'major', hint: 'Every nut on FDA\'s list',
    offTags: ['en:nuts'],
    keywords: [...ALL_NUT_WORDS, 'tree nuts', 'tree nut', 'nuts', 'nut', 'nut butter', 'nut oil', 'mixed nuts', 'praline', 'nut flour', 'nut milk'],
    unclearKeywords: ['nougat'],
    exclude: ['nutmeg', 'butternut', 'water chestnut', 'coconut', 'doughnut', 'doughnuts', 'donut', 'nut free', 'tree nut free', 'peanut', 'peanuts'],
    often: NUT_OFTEN,
    sometimes: NUT_SOMETIMES,
    swap: 'Look for "nut-free" products, ideally made in a nut-free facility. Check "may contain" statements on chocolate, baked goods, granola, and pesto.',
    categorySwaps: {
      spreads: 'Sunflower seed butter or (if allowed) peanut butter made in a tree-nut-free facility.',
      'dairy-alt': 'Oat, soy, pea, or rice milk.',
      candy: 'Brands made in dedicated nut-free facilities.',
    },
  },
  {
    id: 'peanut', label: 'Peanuts', group: 'major',
    offTags: ['en:peanuts'],
    keywords: ['peanut', 'peanuts', 'peanut butter', 'peanut oil', 'peanut flour', 'groundnut', 'groundnuts', 'arachis oil', 'monkey nuts'],
    exclude: ['peanut free'],
    often: ['spreads', 'candy', 'snacks'],
    sometimes: ['baked-goods', 'cereal', 'ice-cream', 'condiments', 'frozen-meals', 'plant-protein', 'dessert-mix'],
    swap: 'Look for "peanut-free" and check "may contain peanuts" warnings on chocolate, baked goods, and granola bars.',
    categorySwaps: { spreads: 'Sunflower seed butter, soy-nut butter, or (if tree nuts are OK) almond butter.' },
  },
  {
    id: 'wheat', label: 'Wheat', group: 'major',
    // Open Food Facts only has a "gluten" tag, which could also mean barley or rye.
    broadTags: ['en:gluten'],
    keywords: ['wheat', 'wheat flour', 'enriched flour', 'enriched wheat flour', 'bleached flour', 'unbleached flour', 'all purpose flour', 'semolina', 'durum', 'spelt', 'farina', 'farro', 'bulgur', 'couscous', 'seitan', 'graham', 'einkorn', 'emmer', 'kamut', 'triticale', 'wheat starch', 'wheat gluten', 'vital wheat gluten'],
    unclearKeywords: ['flour', 'modified food starch', 'soy sauce'],
    exclude: ['buckwheat flour', 'sorghum flour', 'potato flour', 'quinoa flour', 'teff flour', 'millet flour', 'bean flour', 'oat flour', 'buckwheat', 'rice flour', 'almond flour', 'coconut flour', 'corn flour', 'chickpea flour', 'tapioca flour', 'cassava flour', 'wheat free'],
    often: ['bread', 'tortillas', 'baked-goods', 'cereal', 'grains', 'boxed-meals', 'frozen-meals', 'snacks', 'dessert-mix', 'flour'],
    sometimes: ['candy', 'canned', 'condiments', 'dressing', 'deli-meat', 'poultry', 'plant-protein', 'ice-cream'],
    swap: 'Look for "wheat-free" or "gluten-free" (gluten-free products are wheat-free). Barley and rye are fine for wheat allergy unless you also avoid gluten.',
    categorySwaps: {
      bread: 'Gluten-free bread, or rye/barley breads if your doctor says those are OK.',
      grains: 'Rice, quinoa, or rice/corn/chickpea pasta.',
      condiments: 'Tamari or coconut aminos instead of soy sauce.',
    },
  },
  {
    id: 'soy', label: 'Soy', group: 'major',
    offTags: ['en:soybeans'],
    keywords: ['soy', 'soya', 'soybean', 'soybeans', 'soy lecithin', 'soy protein', 'soy flour', 'soy sauce', 'tofu', 'tempeh', 'miso', 'tamari', 'edamame', 'natto', 'textured vegetable protein'],
    unclearKeywords: ['lecithin'],
    exclude: ['soy free'],
    often: ['plant-protein', 'dairy-alt', 'baked-goods', 'bread', 'candy', 'snacks', 'frozen-meals', 'dressing', 'condiments'],
    sometimes: ['cereal', 'chips', 'deli-meat', 'canned', 'boxed-meals', 'coffee-creamer', 'frosting', 'ice-cream', 'spreads'],
    swap: 'Look for "soy-free". Highly refined soybean oil and soy lecithin are exempt from US allergen labeling and many people with soy allergy tolerate them, but check with your doctor.',
    categorySwaps: {
      'plant-protein': 'Seitan (if wheat is OK), beans, lentils, or pea-protein products.',
      'dairy-alt': 'Oat, pea, rice, or almond milk.',
      condiments: 'Coconut aminos instead of soy sauce.',
    },
  },
  {
    id: 'sesame', label: 'Sesame', group: 'major',
    offTags: ['en:sesame-seeds'],
    keywords: ['sesame', 'sesame seed', 'sesame seeds', 'sesame oil', 'tahini', 'benne', 'gomasio', 'halvah', 'halva'],
    exclude: ['sesame free'],
    often: [],
    sometimes: ['bread', 'snacks', 'salsa', 'condiments', 'dressing', 'frozen-meals', 'candy', 'baked-goods'],
    swap: 'Since 2023 US labels must declare sesame, but some bakeries added it to products rather than clean their lines, so check bread and buns carefully. Hummus usually contains tahini.',
    categorySwaps: { salsa: 'Tahini-free hummus or bean dips.', bread: 'Brands that state they are sesame-free.' },
  },

  // ---------- specific tree nuts ----------
  ...SPECIFIC_NUTS.map<ProfileItem>((n) => ({
    id: n.id,
    label: n.label,
    group: 'tree-nut',
    hint: n.hint,
    broadTags: ['en:nuts'],
    keywords: n.keywords,
    exclude: ['nut free', 'tree nut free', `${n.keywords[0]} free`, n.id === 'pine-nut' ? 'pine nut free' : ''].filter(Boolean),
    often: n.id === 'almond' || n.id === 'hazelnut' ? ['candy', 'spreads'] : [],
    sometimes: n.id === 'almond' ? ['baked-goods', 'snacks', 'cereal', 'dairy-alt'] : n.id === 'pine-nut' ? ['condiments'] : NUT_OFTEN,
    swap: `Check for ${n.label.toLowerCase()} in the ingredients and "may contain tree nuts" warnings. A generic "tree nuts" or "nuts" warning may include it.`,
  })),

  // ---------- other allergens & sensitivities ----------
  {
    id: 'coconut', label: 'Coconut', group: 'other', hint: 'Dropped from FDA\'s tree-nut list in 2025',
    keywords: ['coconut', 'coconut oil', 'coconut milk', 'coconut cream', 'coconut flour', 'coconut sugar', 'copra'],
    often: ['dairy-alt'],
    sometimes: ['candy', 'baked-goods', 'snacks', 'yogurt', 'ice-cream', 'coffee-creamer', 'cereal', 'plant-protein'],
    swap: 'Coconut must still be in the ingredient list, but since 2025 it no longer appears in "Contains: tree nuts" statements, so read the full list.',
  },
  {
    id: 'mollusks', label: 'Mollusks', group: 'other', hint: 'Clams, oysters, squid',
    offTags: ['en:molluscs'],
    keywords: ['clam', 'clams', 'oyster', 'oysters', 'oyster sauce', 'mussel', 'mussels', 'scallop', 'scallops', 'squid', 'calamari', 'octopus', 'snail', 'escargot', 'abalone'],
    often: ['seafood'],
    sometimes: ['condiments', 'canned', 'frozen-meals'],
    swap: 'Not a US major allergen, so it won\'t be in "Contains" statements. Watch for oyster sauce and clam juice.',
  },
  {
    id: 'mustard', label: 'Mustard', group: 'other',
    offTags: ['en:mustard'],
    keywords: ['mustard', 'mustard seed', 'mustard flour', 'mustard oil'],
    unclearKeywords: ['spices', 'spice'],
    often: ['condiments'],
    sometimes: ['dressing', 'deli-meat', 'pickles', 'snacks', 'chips', 'canned', 'frozen-meals'],
    swap: 'US labels can hide mustard under "spices", so contact the maker if a label just says "spices".',
  },
  {
    id: 'celery', label: 'Celery', group: 'other',
    offTags: ['en:celery'],
    keywords: ['celery', 'celeriac', 'celery seed', 'celery salt', 'celery powder', 'celery juice'],
    unclearKeywords: ['celery flavor'],
    often: [],
    sometimes: ['canned', 'deli-meat', 'condiments', 'frozen-meals', 'snacks', 'chips', 'boxed-meals'],
    swap: 'Watch for celery powder in "uncured" deli meats and celery in soups and stocks.',
  },
  {
    id: 'lupin', label: 'Lupin', group: 'other',
    offTags: ['en:lupin'],
    keywords: ['lupin', 'lupine', 'lupin flour', 'lupini'],
    often: [],
    sometimes: ['plant-protein', 'baked-goods', 'grains'],
    swap: 'Lupin flour shows up in some gluten-free and high-protein foods; it cross-reacts with peanut for some people.',
  },
  {
    id: 'sulfites', label: 'Sulfites', group: 'other',
    offTags: ['en:sulphur-dioxide-and-sulphites'],
    keywords: ['sulfite', 'sulfites', 'sulphite', 'sulphites', 'sulfur dioxide', 'sodium bisulfite', 'sodium metabisulfite', 'potassium metabisulfite', 'potassium bisulfite', 'sodium sulfite', 'e220', 'e221', 'e222', 'e223', 'e224', 'e225', 'e226', 'e227', 'e228'],
    often: [],
    sometimes: ['fruit', 'juice', 'cherries', 'pickles', 'condiments', 'snacks', 'canned'],
    swap: 'Common in dried fruit, wine, bottled lemon juice, and maraschino cherries. Choose unsulfured dried fruit.',
    categorySwaps: { fruit: 'Unsulfured dried fruit, or fresh fruit.' },
  },
  {
    id: 'corn', label: 'Corn', group: 'other',
    keywords: ['corn', 'maize', 'cornstarch', 'corn starch', 'corn syrup', 'high fructose corn syrup', 'cornmeal', 'corn flour', 'polenta', 'hominy', 'masa', 'corn oil', 'corn syrup solids'],
    unclearKeywords: ['dextrose', 'maltodextrin', 'modified food starch'],
    often: ['chips', 'tortillas', 'cereal', 'soda', 'candy'],
    sometimes: ['snacks', 'baked-goods', 'condiments', 'dressing', 'frozen-meals', 'juice', 'sports-drinks', 'canned', 'deli-meat'],
    swap: 'Corn-derived ingredients (dextrose, maltodextrin, some starches) often aren\'t named as corn. Short ingredient lists are the safest bet.',
  },
]

/** Name of the thing to avoid: "Gluten", "Animal products", "Milk / dairy"… */
export const conflictName = (p: ProfileItem) => p.conflict ?? p.label

export const PROFILE_BY_ID: Record<string, ProfileItem> = Object.fromEntries(PROFILE_ITEMS.map((p) => [p.id, p]))

export const PROFILE_GROUPS: { id: ProfileGroup; title: string; note?: string }[] = [
  { id: 'diet', title: 'Diet' },
  { id: 'major', title: 'Major allergens', note: 'The 9 allergens US labels must declare.' },
  { id: 'tree-nut', title: 'Specific tree nuts', note: 'Pick these if you only react to some nuts.' },
  { id: 'other', title: 'Other allergens & sensitivities', note: 'US labels don\'t have to call these out in a "Contains" line.' },
]
