export const SECTIONS = [
  'Produce',
  'Bakery & Bread',
  'Breakfast',
  'Dairy & Alternatives',
  'Meat, Seafood & Protein',
  'Pantry',
  'Sauces & Condiments',
  'Snacks',
  'Candy & Baking',
  'Beverages',
  'Frozen',
  'Other',
] as const

export type Section = (typeof SECTIONS)[number]

export interface Category {
  id: string
  label: string
  section: Section
  /** Words/phrases that map a list line to this category. Lowercase, singular or plural both OK. */
  keywords: string[]
  /** Skip Open Food Facts product lookups (produce, eggs, plain staples) where they add nothing. */
  noLookup?: boolean
  /** Extra Open Food Facts search clause (Lucene) to keep results on-topic, e.g. frosting vs "Frosted Flakes". */
  offFilter?: string
  /** Plain-English "what to grab instead" guidance. */
  cleaner: string
  /** How often typical US products in this category are ultra-processed (NOVA 4). Shown in "processed" mode. */
  processing?: 'often' | 'sometimes' | 'rarely'
  /** Less-processed alternatives to look for. */
  swap?: string
  /** Non-food (paper towels, soap…): no checks. */
  nonFood?: boolean
}

export const CATEGORIES: Category[] = [
  {
    id: 'fruit', label: 'Fruit', section: 'Produce', noLookup: true,
    processing: 'rarely',
    swap: "Fresh, frozen, or dried fruit with nothing added. Skip fruit cups in syrup and \"fruit snacks\".",
    keywords: ['fruit', 'apple', 'banana', 'orange', 'clementine', 'mandarin', 'lemon', 'lime', 'berries', 'strawberry', 'blueberry', 'raspberry', 'blackberry', 'grape', 'avocado', 'mango', 'pineapple', 'peach', 'pear', 'plum', 'watermelon', 'melon', 'cantaloupe', 'kiwi', 'cherries', 'fresh cherries', 'grapefruit', 'pomegranate', 'dates', 'raisins', 'frozen fruit'],
    cleaner: 'Fresh fruit is about as clean as it gets. If you buy oranges to zest, skip any marked "Color added".',
  },
  {
    id: 'vegetables', label: 'Vegetables', section: 'Produce', noLookup: true,
    processing: 'rarely',
    swap: "Fresh or plain frozen vegetables. Sauced or seasoned frozen veggies are more processed.",
    keywords: ['vegetables', 'veggies', 'veg', 'lettuce', 'spinach', 'kale', 'arugula', 'carrot', 'onion', 'garlic', 'potato', 'sweet potato', 'tomato', 'pepper', 'bell pepper', 'jalapeno', 'broccoli', 'cauliflower', 'cucumber', 'celery', 'mushroom', 'zucchini', 'squash', 'salad', 'salad mix', 'herbs', 'cilantro', 'parsley', 'basil', 'ginger', 'corn on the cob', 'green beans', 'asparagus', 'cabbage', 'brussels sprouts', 'scallions', 'green onions', 'leeks', 'beets', 'frozen vegetables', 'frozen veggies', 'edamame', 'peas'],
    cleaner: 'Fresh or plain frozen vegetables have no additives to worry about.',
  },
  {
    id: 'bread', label: 'Bread & buns', section: 'Bakery & Bread', offFilter: 'NOT categories:"en:pickles"',
    processing: 'often',
    swap: "Mass-produced sliced bread is usually ultra-processed (emulsifiers, dough conditioners, added flavors). Bakery bread or loaves with a short list (flour, water, yeast, salt), sourdough, or sprouted-grain bread are less processed.",
    keywords: ['bread', 'loaf', 'sourdough', 'white bread', 'wheat bread', 'whole wheat bread', 'bagel', 'buns', 'hamburger buns', 'hot dog buns', 'rolls', 'dinner rolls', 'english muffins', 'pita', 'naan', 'brioche', 'sandwich bread', 'rye bread', 'ciabatta', 'baguette', 'pizza dough'],
    cleaner: 'Look for "unbromated flour" and no azodicarbonamide. Bakery-made sourdough and many whole-grain or organic loaves skip dough conditioners entirely.',
  },
  {
    id: 'tortillas', label: 'Tortillas & wraps', section: 'Bakery & Bread',
    processing: 'sometimes',
    swap: "Corn tortillas made from just corn, water, and lime, or flour tortillas with five or so ingredients.",
    keywords: ['tortillas', 'tortilla', 'flour tortillas', 'corn tortillas', 'wraps', 'taco shells', 'tostadas'],
    cleaner: 'Corn tortillas usually have the shortest ingredient lists. For flour tortillas, check for propylparaben.',
  },
  {
    id: 'baked-goods', label: 'Cakes, cookies & pastries', section: 'Bakery & Bread',
    processing: 'often',
    swap: "Bakery-made items or baking at home. Packaged snack cakes and cookies are almost always ultra-processed.",
    keywords: ['cake', 'birthday cake', 'cupcakes', 'cookies', 'donuts', 'doughnuts', 'muffins', 'pastries', 'pie', 'brownies', 'snack cakes', 'croissants', 'danish', 'cinnamon rolls', 'pound cake', 'cheesecake', 'twinkies', 'oreos'],
    cleaner: 'Plain or naturally colored versions are easy to find. White powdered or brightly frosted items are most likely to use titanium dioxide or synthetic dyes.',
  },
  {
    id: 'cereal', label: 'Cereal & breakfast', section: 'Breakfast', offFilter: 'categories:"en:breakfast-cereals"',
    processing: 'often',
    swap: "Plain rolled or steel-cut oats, shredded wheat, puffed whole grains, or muesli with no added flavors or colors.",
    keywords: ['cereal', 'kids cereal', 'granola', 'oatmeal', 'instant oatmeal', 'oats', 'muesli', 'pop tarts', 'toaster pastries', 'froot loops', 'lucky charms', 'cheerios', 'corn flakes', 'frosted flakes', 'cap n crunch', 'trix', 'fruity pebbles'],
    cleaner: 'Colorful kids\' cereals are the most likely to have Red 40 and Yellow 5/6. Several brands now sell versions colored with fruit and vegetable juice; plain oats, shredded wheat, and many granolas have no dyes.',
  },
  {
    id: 'dairy-milk', label: 'Milk & cream', section: 'Dairy & Alternatives',
    processing: 'rarely',
    swap: "Plain milk is minimally processed. Flavored milks and \"milk drinks\" often add sweeteners, flavors, and gums.",
    keywords: ['milk', 'whole milk', '2% milk', 'skim milk', 'chocolate milk', 'half and half', 'heavy cream', 'whipping cream', 'cream', 'buttermilk', 'lactose free milk'],
    cleaner: 'Look for "from cows not treated with rBST" or USDA Organic.',
  },
  {
    id: 'dairy-alt', label: 'Plant milk', section: 'Dairy & Alternatives',
    processing: 'sometimes',
    swap: "Many plant milks add gums, emulsifiers, and flavors. Look for short lists (e.g. oats, water, salt), or blend your own.",
    keywords: ['oat milk', 'almond milk', 'soy milk', 'plant milk', 'coconut milk beverage', 'cashew milk', 'rice milk', 'pea milk', 'non dairy milk', 'nondairy milk', 'dairy free milk', 'oatmilk', 'oatly', 'silk'],
    cleaner: 'Plant milks rarely contain flagged additives. Unsweetened versions have the shortest ingredient lists.',
  },
  {
    id: 'coffee-creamer', label: 'Coffee creamer', section: 'Dairy & Alternatives',
    processing: 'often',
    swap: "Plain milk, half-and-half, or a plant milk with a short ingredient list instead of flavored creamer.",
    keywords: ['creamer', 'coffee creamer', 'coffee mate', 'non dairy creamer', 'oat creamer'],
    cleaner: 'Some flavored creamers use titanium dioxide for whiteness. Half-and-half or a plain plant creamer avoids it.',
  },
  {
    id: 'yogurt', label: 'Yogurt', section: 'Dairy & Alternatives',
    processing: 'sometimes',
    swap: "Plain yogurt (milk and cultures) with your own fruit or honey. Flavored and kids' yogurts often add flavors, thickeners, and sweeteners.",
    keywords: ['yogurt', 'yoghurt', 'greek yogurt', 'kids yogurt', 'yogurt tubes', 'gogurt', 'dairy free yogurt', 'oat yogurt', 'coconut yogurt'],
    cleaner: 'Plain yogurt is the safe bet. Some kids\' yogurts use synthetic colors; for dairy yogurt, organic or rBST-free brands avoid growth hormone.',
  },
  {
    id: 'cheese', label: 'Cheese', section: 'Dairy & Alternatives',
    processing: 'sometimes',
    swap: "Block or natural cheese. American \"singles\" and cheese spreads are ultra-processed.",
    keywords: ['cheese', 'cheddar', 'mozzarella', 'parmesan', 'string cheese', 'cream cheese', 'shredded cheese', 'sliced cheese', 'american cheese', 'feta', 'swiss cheese', 'vegan cheese', 'cottage cheese', 'brie', 'goat cheese'],
    cleaner: 'Cheese is usually colored with annatto (a plant color), not synthetic dye. Organic or rBST-free labels address growth hormone.',
  },
  {
    id: 'butter', label: 'Butter & spreads', section: 'Dairy & Alternatives',
    processing: 'sometimes',
    swap: "Plain butter, or a plant butter with a short list. Most margarines and spreads are ultra-processed.",
    keywords: ['butter', 'margarine', 'vegan butter', 'plant butter', 'ghee'],
    cleaner: 'Plain butter or plant butter is usually fine. Organic or rBST-free labels address growth hormone in dairy butter.',
  },
  {
    id: 'eggs', label: 'Eggs', section: 'Dairy & Alternatives', noLookup: true,
    processing: 'rarely',
    swap: "Plain eggs. Liquid egg substitutes are more processed.",
    keywords: ['eggs', 'egg', 'dozen eggs', 'egg whites', 'just egg', 'vegan egg'],
    cleaner: 'Eggs have no additives to worry about.',
  },
  {
    id: 'ice-cream', label: 'Ice cream & frozen desserts', section: 'Frozen',
    processing: 'often',
    swap: "Ice cream with a short list (cream, milk, sugar, eggs, real flavorings), or frozen bananas blended into \"nice cream\".",
    keywords: ['ice cream', 'popsicles', 'ice pops', 'frozen yogurt', 'gelato', 'sorbet', 'sherbet', 'non dairy ice cream', 'vegan ice cream', 'ice cream sandwiches'],
    cleaner: 'Brightly colored flavors (mint, bubblegum, rainbow sherbet) are the ones to check for dyes.',
  },
  {
    id: 'beef', label: 'Beef', section: 'Meat, Seafood & Protein',
    processing: 'rarely',
    swap: "Plain cuts or ground beef. Pre-marinated and formed patties can be more processed.",
    keywords: ['beef', 'ground beef', 'steak', 'burger', 'burgers', 'hamburger meat', 'roast', 'brisket', 'ribs'],
    cleaner: 'USDA Organic, grass-fed, or "no beta-agonists" claims mean no ractopamine.',
  },
  {
    id: 'pork', label: 'Pork', section: 'Meat, Seafood & Protein',
    processing: 'rarely',
    swap: "Plain cuts. Pre-seasoned and \"enhanced\" (injected) pork is more processed.",
    keywords: ['pork', 'pork chops', 'pork loin', 'pork shoulder', 'tenderloin', 'ground pork'],
    cleaner: 'USDA Organic or "raised without ractopamine" labels avoid the growth drug.',
  },
  {
    id: 'poultry', label: 'Chicken & turkey', section: 'Meat, Seafood & Protein',
    processing: 'sometimes',
    swap: "Plain chicken or turkey. Nuggets, tenders, and formed patties are ultra-processed; try breading and baking chicken at home.",
    keywords: ['chicken', 'chicken breast', 'chicken thighs', 'wings', 'whole chicken', 'turkey', 'ground turkey', 'rotisserie chicken', 'chicken nuggets', 'nuggets', 'chicken tenders'],
    cleaner: '"Air-chilled" chicken is usually processed with less water and fewer chemical rinses.',
  },
  {
    id: 'deli-meat', label: 'Bacon, sausage & deli meat', section: 'Meat, Seafood & Protein',
    processing: 'often',
    swap: "Roast your own chicken or turkey for sandwiches, or choose deli meat with a short ingredient list. Hot dogs, bologna, and most sausages are ultra-processed.",
    keywords: ['bacon', 'sausage', 'hot dogs', 'deli meat', 'lunch meat', 'ham', 'salami', 'pepperoni', 'turkey slices', 'cold cuts', 'bologna', 'jerky', 'prosciutto'],
    cleaner: 'Organic pork products avoid ractopamine.',
  },
  {
    id: 'seafood', label: 'Fish & seafood', section: 'Meat, Seafood & Protein', noLookup: true,
    processing: 'rarely',
    swap: "Plain fresh, frozen, or canned fish. Fish sticks and imitation crab are ultra-processed.",
    keywords: ['fish', 'salmon', 'tuna', 'canned tuna', 'shrimp', 'cod', 'tilapia', 'crab', 'scallops', 'sardines', 'fish sticks'],
    cleaner: 'No additives from this list are common in plain fish or seafood.',
  },
  {
    id: 'plant-protein', label: 'Tofu & plant protein', section: 'Meat, Seafood & Protein',
    processing: 'sometimes',
    swap: "Tofu, tempeh, beans, and lentils are minimally processed. Most plant-based burgers, sausages, and nuggets are ultra-processed.",
    keywords: ['tofu', 'tempeh', 'seitan', 'veggie burgers', 'veggie burger', 'plant based burger', 'beyond burger', 'impossible burger', 'vegan sausage', 'vegan nuggets', 'meatless', 'plant protein', 'veggie dogs'],
    cleaner: 'Tofu and tempeh have very short ingredient lists. Plant-based burgers sometimes use beet juice for color, which is fine.',
  },
  {
    id: 'flour', label: 'Flour & baking staples', section: 'Candy & Baking',
    processing: 'rarely',
    swap: "Plain flour, sugar, and baking staples are fine as cooking ingredients.",
    keywords: ['flour', 'all purpose flour', 'bread flour', 'self rising flour', 'yeast', 'baking powder', 'baking soda', 'cornstarch', 'sugar', 'brown sugar', 'powdered sugar', 'vanilla', 'vanilla extract', 'chocolate chips', 'cocoa'],
    cleaner: 'Choose flour labeled "unbromated". Most major home-baking flour brands are unbromated.',
  },
  {
    id: 'frosting', label: 'Frosting, sprinkles & decorating', section: 'Candy & Baking', offFilter: 'categories:"en:baking-decorations"',
    processing: 'often',
    swap: "Homemade frosting from butter (or plant butter), powdered sugar, and vanilla. Color it with beet, spirulina, or turmeric powder.",
    keywords: ['frosting', 'icing', 'sprinkles', 'cake decorations', 'decorating gel', 'food coloring', 'fondant', 'cake frosting', 'bday frosting', 'birthday frosting', 'nonpareils', 'candy melts'],
    cleaner: 'White frosting often uses titanium dioxide; colored frosting and sprinkles often use Red 40, Yellow 5/6, or Red 3. Naturally colored sprinkles and plant-based food coloring (beet, spirulina, turmeric) are widely sold now.',
  },
  {
    id: 'dessert-mix', label: 'Cake mix, gelatin & pudding', section: 'Candy & Baking',
    processing: 'often',
    swap: "Scratch recipes; most cake mixes, puddings, and gelatin desserts are ultra-processed.",
    keywords: ['cake mix', 'brownie mix', 'cookie mix', 'muffin mix', 'jello', 'jell o', 'gelatin', 'pudding', 'pudding mix', 'pancake mix', 'waffle mix', 'cookie dough', 'funfetti'],
    cleaner: 'Plain chocolate or vanilla mixes usually skip dyes; "confetti" and colored gelatin flavors usually don\'t.',
  },
  {
    id: 'candy', label: 'Candy & chocolate', section: 'Candy & Baking',
    processing: 'often',
    swap: "Plain dark chocolate (cocoa, sugar, cocoa butter), dried fruit, or nuts.",
    keywords: ['candy', 'chocolate', 'chocolate bar', 'gummies', 'gummy bears', 'skittles', 'm&ms', 'm and ms', 'lollipops', 'marshmallows', 'jelly beans', 'licorice', 'sour candy', 'mints', 'fruit snacks', 'peeps', 'starburst', 'twizzlers', 'halloween candy', 'easter candy'],
    cleaner: 'Plain chocolate rarely has flagged additives. For colorful candy, several brands now use fruit and vegetable colors; check the label because recipes have been changing quickly.',
  },
  {
    id: 'gum', label: 'Gum', section: 'Candy & Baking',
    processing: 'often',
    swap: "Almost all gum is ultra-processed (gum base, sweeteners, flavors). Chicle-based gums have the shortest lists.",
    keywords: ['gum', 'chewing gum', 'bubble gum', 'sugar free gum'],
    cleaner: 'Some gums have titanium dioxide in the coating or synthetic dyes. Uncoated or "no artificial colors" gums avoid both.',
  },
  {
    id: 'cherries', label: 'Maraschino & cocktail cherries', section: 'Pantry',
    processing: 'often',
    swap: "Frozen or jarred dark cherries without added color.",
    keywords: ['maraschino cherries', 'maraschino', 'cocktail cherries', 'sundae cherries', 'candied cherries'],
    cleaner: 'Classic bright-red maraschino cherries often use Red 3 or Red 40. Look for ones colored with fruit or vegetable juice or "no artificial dyes."',
  },
  {
    id: 'pickles', label: 'Pickles & relish', section: 'Pantry',
    processing: 'sometimes',
    swap: "Pickles made with cucumbers, vinegar, water, salt, and spices; refrigerated pickles often have the shortest lists.",
    keywords: ['pickles', 'pickle', 'relish', 'sweet relish', 'dill pickles', 'bread and butter pickles', 'pickled jalapenos', 'olives', 'sauerkraut'],
    cleaner: 'Bright green relish and some pickles use Yellow 5. Many brands skip it; check for turmeric instead.',
  },
  {
    id: 'grains', label: 'Pasta, rice & grains', section: 'Pantry', noLookup: true,
    processing: 'rarely',
    swap: "Plain pasta, rice, oats, and grains.",
    keywords: ['pasta', 'spaghetti', 'penne', 'noodles', 'rice', 'brown rice', 'quinoa', 'couscous', 'lentils', 'barley', 'macaroni'],
    cleaner: 'Plain pasta, rice, and grains have nothing from this list.',
  },
  {
    id: 'boxed-meals', label: 'Boxed meals & instant noodles', section: 'Pantry',
    processing: 'often',
    swap: "Pasta with real cheese and milk, or plain noodles with your own seasoning. Boxed and instant meals are almost always ultra-processed.",
    keywords: ['mac and cheese', 'mac n cheese', 'mac & cheese', 'macaroni and cheese', 'kraft dinner', 'ramen', 'instant noodles', 'cup noodles', 'hamburger helper', 'rice a roni', 'boxed meal'],
    cleaner: 'Most big mac-and-cheese brands now color with paprika, annatto, and turmeric. Check older or store-brand boxes for Yellow 5/6.',
  },
  {
    id: 'canned', label: 'Canned goods & soup', section: 'Pantry',
    processing: 'sometimes',
    swap: "Plain canned beans, tomatoes, and vegetables. Canned soups often add flavorings, yeast extract, and modified starch; look for short lists.",
    keywords: ['canned beans', 'beans', 'black beans', 'chickpeas', 'kidney beans', 'soup', 'broth', 'stock', 'canned tomatoes', 'diced tomatoes', 'tomato paste', 'canned corn', 'refried beans', 'coconut milk', 'canned vegetables', 'chili'],
    cleaner: 'Canned beans, tomatoes, and broth rarely have anything from this list.',
  },
  {
    id: 'spreads', label: 'Peanut butter, jam & spreads', section: 'Pantry',
    processing: 'sometimes',
    swap: "Peanut butter with just peanuts and salt, jam made from fruit, sugar, and pectin, and pure maple syrup. \"Pancake syrup\" and hazelnut spreads are ultra-processed.",
    keywords: ['peanut butter', 'almond butter', 'nut butter', 'jam', 'jelly', 'preserves', 'nutella', 'honey', 'maple syrup', 'syrup', 'pancake syrup'],
    cleaner: 'Nothing from this list is common here. Peanut butter with just peanuts (and salt) is the simplest.',
  },
  {
    id: 'oils-spices', label: 'Oils, vinegar & spices', section: 'Pantry', noLookup: true,
    processing: 'rarely',
    swap: "Plain oils, vinegar, salt, and single spices. Some seasoning packets add MSG, maltodextrin, or flavors.",
    keywords: ['oil', 'olive oil', 'vegetable oil', 'canola oil', 'avocado oil', 'coconut oil', 'cooking spray', 'vinegar', 'salt', 'black pepper', 'spices', 'seasoning', 'cinnamon', 'cumin', 'paprika', 'taco seasoning', 'garlic powder'],
    cleaner: 'Plain oils and spices have nothing from this list.',
  },
  {
    id: 'salsa', label: 'Salsa & dips', section: 'Sauces & Condiments',
    processing: 'rarely',
    swap: "Fresh or jarred tomato salsa with vegetables, vinegar, and spices. Queso and creamy dips are often ultra-processed.",
    keywords: ['salsa', 'dip', 'queso', 'hummus', 'guacamole', 'bean dip', 'spinach dip', 'french onion dip', 'pico de gallo', 'tzatziki'],
    cleaner: 'Fresh or jarred tomato salsas are usually clean. Neon-orange queso dips sometimes use Yellow 5/6.',
  },
  {
    id: 'condiments', label: 'Condiments & sauces', section: 'Sauces & Condiments',
    processing: 'sometimes',
    swap: "Ketchup and sauces without high-fructose corn syrup or added flavors, or simple homemade versions.",
    keywords: ['ketchup', 'mustard', 'mayo', 'mayonnaise', 'vegan mayo', 'bbq sauce', 'barbecue sauce', 'hot sauce', 'sriracha', 'soy sauce', 'teriyaki', 'pasta sauce', 'marinara', 'tomato sauce', 'pizza sauce', 'pesto', 'alfredo sauce', 'gravy', 'steak sauce', 'worcestershire', 'taco sauce'],
    cleaner: 'Most condiments are fine. A few sauces and glazes use synthetic dyes; check brightly colored ones.',
  },
  {
    id: 'dressing', label: 'Salad dressing', section: 'Sauces & Condiments',
    processing: 'often',
    swap: "Olive oil with vinegar or lemon, or bottled dressings with a short list of recognizable ingredients.",
    keywords: ['salad dressing', 'dressing', 'ranch', 'italian dressing', 'caesar dressing', 'vinaigrette', 'thousand island', 'french dressing', 'blue cheese dressing'],
    cleaner: 'Creamy white dressings occasionally use titanium dioxide; bright orange French dressing sometimes uses dyes. Vinaigrettes are usually fine.',
  },
  {
    id: 'chips', label: 'Chips', section: 'Snacks',
    processing: 'sometimes',
    swap: "Plain chips with three ingredients (potatoes or corn, oil, salt). Flavored chips almost always add flavorings and enhancers.",
    keywords: ['chips', 'potato chips', 'tortilla chips', 'doritos', 'cheetos', 'crisps', 'kettle chips', 'pita chips', 'veggie chips', 'corn chips', 'fritos', 'takis', 'puffs', 'cheese puffs'],
    cleaner: 'Plain salted chips are usually fine. "Nacho cheese", "flamin\' hot", and other brightly colored flavors are where Red 40 and Yellow 5/6 show up.',
  },
  {
    id: 'snacks', label: 'Crackers & snacks', section: 'Snacks',
    processing: 'often',
    swap: "Nuts, popcorn kernels, fruit, or crackers with a short list. Most flavored snack crackers and bars are ultra-processed.",
    keywords: ['crackers', 'pretzels', 'popcorn', 'granola bars', 'protein bars', 'goldfish', 'cheez its', 'cheez-its', 'trail mix', 'nuts', 'almonds', 'peanuts', 'rice cakes', 'snack bars', 'snacks', 'kids snacks', 'graham crackers', 'animal crackers'],
    cleaner: 'Most crackers and pretzels are fine. Colored snack crackers and some kids\' snacks use synthetic dyes.',
  },
  {
    id: 'soda', label: 'Soda', section: 'Beverages',
    processing: 'often',
    swap: "Sparkling water with a splash of juice, or unsweetened flavored seltzer.",
    keywords: ['soda', 'pop', 'cola', 'coke', 'diet coke', 'pepsi', 'sprite', 'root beer', 'ginger ale', 'mountain dew', 'dr pepper', 'orange soda', 'fanta', 'soft drinks'],
    cleaner: 'Clear and cola sodas rarely use flagged dyes; orange, red, and neon-green sodas often use Red 40 or Yellow 5/6.',
  },
  {
    id: 'sports-drinks', label: 'Sports & energy drinks', section: 'Beverages',
    processing: 'often',
    swap: "Water. For long workouts, coconut water or water with a pinch of salt and some juice.",
    keywords: ['gatorade', 'powerade', 'sports drink', 'sports drinks', 'electrolyte drink', 'energy drink', 'energy drinks', 'red bull', 'monster', 'bodyarmor', 'prime'],
    cleaner: 'Many sports drinks use synthetic dyes; "no artificial colors" versions and clear electrolyte drinks are easy to find now.',
  },
  {
    id: 'juice', label: 'Juice & drink mixes', section: 'Beverages',
    processing: 'sometimes',
    swap: "100% juice, or whole fruit. Fruit \"drinks\", punches, and powdered mixes are ultra-processed.",
    keywords: ['juice', 'orange juice', 'apple juice', 'grape juice', 'lemonade', 'fruit punch', 'kool aid', 'drink mix', 'juice boxes', 'capri sun', 'cranberry juice', 'hawaiian punch', 'sunny d'],
    cleaner: '100% juice doesn\'t use synthetic dyes. Fruit "drinks", punches, and powdered mixes often do.',
  },
  {
    id: 'water-coffee-tea', label: 'Water, coffee & tea', section: 'Beverages', noLookup: true,
    processing: 'rarely',
    swap: "Plain water, coffee, and tea. Bottled sweetened coffee and tea drinks are more processed.",
    keywords: ['water', 'sparkling water', 'seltzer', 'la croix', 'coffee', 'ground coffee', 'coffee beans', 'k cups', 'tea', 'green tea', 'iced tea', 'kombucha', 'cold brew'],
    cleaner: 'Plain water, coffee, and tea have nothing from this list.',
  },
  {
    id: 'frozen-meals', label: 'Frozen meals & pizza', section: 'Frozen',
    processing: 'often',
    swap: "Plain frozen vegetables, fruit, and proteins to cook yourself. Most frozen pizzas and dinners are ultra-processed.",
    keywords: ['frozen pizza', 'pizza', 'frozen dinner', 'frozen meals', 'tv dinner', 'burritos', 'frozen burritos', 'dumplings', 'pot pie', 'frozen waffles', 'waffles', 'eggo', 'pizza rolls', 'hot pockets', 'lasagna', 'frozen fries', 'fries', 'tater tots'],
    cleaner: 'Frozen pizza crusts and breaded items occasionally use dough conditioners like azodicarbonamide or bromated flour; check the crust ingredients.',
  },
  {
    id: 'household', label: 'Household (not food)', section: 'Other', noLookup: true, nonFood: true,
    keywords: ['paper towels', 'toilet paper', 'tp', 'napkins', 'trash bags', 'garbage bags', 'dish soap', 'soap', 'detergent', 'laundry detergent', 'shampoo', 'conditioner', 'toothpaste', 'sponges', 'foil', 'aluminum foil', 'plastic wrap', 'ziploc', 'ziplock bags', 'batteries', 'diapers', 'wipes', 'tissues', 'cat food', 'dog food', 'cat litter', 'dog treats', 'candles', 'birthday candles', 'balloons', 'plates', 'cups', 'deodorant', 'lotion', 'sunscreen', 'vitamins'],
    cleaner: 'Not a food item, so there is nothing to check.',
  },
  {
    id: 'other', label: 'Other food', section: 'Other',
    processing: 'sometimes',
    swap: "Look for short ingredient lists with things you'd find in a home kitchen.",
    keywords: [],
    cleaner: 'We couldn\'t place this item. Tap "Change" to pick a category, or check the label for the additives listed in About.',
  },
]

export const CATEGORY_BY_ID: Record<string, Category> = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]))
