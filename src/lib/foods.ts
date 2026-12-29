import type { DietFilter } from './nutrition'

export type { DietFilter }
export type Diet = 'veg' | 'non-veg'

export interface Food {
  id: string
  name: string
  serving: string
  kcal: number
  protein: number
  keywords?: string[]
  /** Only set on the built-in non-veg dishes; anything else falls back to `dietOf`. */
  diet?: Diet
}

const NON_VEG_WORDS = [
  'chicken',
  'fish',
  'mutton',
  'beef',
  'pork',
  'prawn',
  'egg',
  'meen',
  'kozhi',
  'kori',
  'pandi',
  'keema',
  'kheema',
]

export function dietOf(food: Food): Diet {
  if (food.diet) return food.diet
  const text = `${food.name} ${(food.keywords ?? []).join(' ')}`.toLowerCase()
  return NON_VEG_WORDS.some((word) => new RegExp(`\\b${word}(s|es)?\\b`).test(text)) ? 'non-veg' : 'veg'
}

export function matchesDiet(food: Food, filter: DietFilter): boolean {
  return filter === 'all' || dietOf(food) === 'veg'
}

export const FOODS: Food[] = [
  { id: 'idli', name: 'Idli', serving: '1 idli (50 g)', kcal: 58, protein: 2, keywords: ['idly'] },
  { id: 'dosa', name: 'Plain dosa', serving: '1 dosa (90 g)', kcal: 135, protein: 3.2, keywords: ['dose', 'sada dosa'] },
  { id: 'masala-dosa', name: 'Masala dosa', serving: '1 dosa (150 g)', kcal: 250, protein: 5.5, keywords: ['aloo dosa'] },
  { id: 'rava-dosa', name: 'Rava dosa', serving: '1 dosa (100 g)', kcal: 185, protein: 4, keywords: ['semolina dosa'] },
  { id: 'set-dosa', name: 'Set dosa', serving: '1 dosa (70 g)', kcal: 110, protein: 2.6 },
  { id: 'uttapam', name: 'Onion uttapam', serving: '1 uttapam (120 g)', kcal: 190, protein: 4.5, keywords: ['uthappam'] },
  { id: 'appam', name: 'Appam', serving: '1 appam (70 g)', kcal: 120, protein: 2, keywords: ['palappam'] },
  { id: 'puttu', name: 'Puttu', serving: '1 cup (150 g)', kcal: 240, protein: 4.5, keywords: ['puttu kadala'] },
  { id: 'idiyappam', name: 'Idiyappam', serving: '1 piece (60 g)', kcal: 100, protein: 1.8, keywords: ['string hoppers', 'noolappam'] },
  { id: 'pongal', name: 'Ven pongal', serving: '1 cup (200 g)', kcal: 320, protein: 8, keywords: ['khara pongal'] },
  { id: 'upma', name: 'Rava upma', serving: '1 cup (180 g)', kcal: 250, protein: 6, keywords: ['uppuma', 'khara bath', 'kharabath'] },
  { id: 'vada', name: 'Medu vada', serving: '1 vada (60 g)', kcal: 150, protein: 4, keywords: ['urad vada', 'vadai'] },
  { id: 'poori', name: 'Poori', serving: '1 poori (35 g)', kcal: 130, protein: 2, keywords: ['puri'] },
  { id: 'chapathi', name: 'Chapathi', serving: '1 chapathi (40 g)', kcal: 105, protein: 3, keywords: ['roti', 'chapati'] },
  { id: 'parotta', name: 'Kerala parotta', serving: '1 parotta (80 g)', kcal: 260, protein: 4.5, keywords: ['porotta'] },
  { id: 'idli-podi', name: 'Idli podi', serving: '1 tbsp (10 g)', kcal: 45, protein: 1.8, keywords: ['gunpowder', 'molagapodi'] },
  { id: 'coconut-chutney', name: 'Coconut chutney', serving: '2 tbsp (30 g)', kcal: 65, protein: 1.2, keywords: ['thenga chutney'] },
  { id: 'tomato-chutney', name: 'Tomato chutney', serving: '2 tbsp (30 g)', kcal: 40, protein: 0.8 },
  { id: 'steamed-rice', name: 'Steamed rice', serving: '1 cup cooked (150 g)', kcal: 200, protein: 4.2, keywords: ['white rice', 'sadam', 'choru'] },
  { id: 'matta-rice', name: 'Kerala matta rice', serving: '1 cup cooked (150 g)', kcal: 210, protein: 4.5, keywords: ['red rice', 'brown rice'] },
  { id: 'curd-rice', name: 'Curd rice', serving: '1 cup (200 g)', kcal: 250, protein: 6, keywords: ['thayir sadam', 'mosaranna'] },
  { id: 'lemon-rice', name: 'Lemon rice', serving: '1 cup (200 g)', kcal: 290, protein: 5, keywords: ['chitranna', 'nimbu rice'] },
  { id: 'tamarind-rice', name: 'Tamarind rice', serving: '1 cup (200 g)', kcal: 310, protein: 5.5, keywords: ['puliyogare', 'pulihora'] },
  { id: 'coconut-rice', name: 'Coconut rice', serving: '1 cup (200 g)', kcal: 330, protein: 5, keywords: ['thengai sadam'] },
  { id: 'sambar', name: 'Sambar', serving: '1 cup (150 ml)', kcal: 95, protein: 4.5, keywords: ['sambhar', 'kuzhambu', 'huli'] },
  { id: 'rasam', name: 'Rasam', serving: '1 cup (150 ml)', kcal: 40, protein: 1.2, keywords: ['saaru', 'charu'] },
  { id: 'thoran', name: 'Vegetable thoran', serving: '1 cup (150 g)', kcal: 130, protein: 3, keywords: ['poriyal', 'palya'] },
  { id: 'avial', name: 'Avial', serving: '1 cup (150 g)', kcal: 160, protein: 3, keywords: ['aviyal'] },
  { id: 'kappa', name: 'Boiled kappa (tapioca)', serving: '1 cup (150 g)', kcal: 160, protein: 1, keywords: ['tapioca', 'kizhangu'] },
  { id: 'kadala-curry', name: 'Kadala curry', serving: '1 cup (150 g)', kcal: 200, protein: 9, keywords: ['chana curry', 'chickpea'] },
  { id: 'sundal', name: 'Sprouts sundal', serving: '1 cup (120 g)', kcal: 140, protein: 8, keywords: ['chundal'] },
  { id: 'raitha', name: 'Onion raitha', serving: '1 cup (100 g)', kcal: 70, protein: 3, keywords: ['raita'] },
  { id: 'fish-curry', name: 'Kerala fish curry', serving: '1 piece with gravy (150 g)', kcal: 190, protein: 20, keywords: ['meen curry'] , diet: 'non-veg' },
  { id: 'fish-fry', name: 'Fish fry', serving: '1 piece (80 g)', kcal: 180, protein: 18, keywords: ['meen varuthathu'] , diet: 'non-veg' },
  { id: 'chicken-curry', name: 'Chicken curry', serving: '1 piece with gravy (150 g)', kcal: 230, protein: 22, keywords: ['kozhi curry'] , diet: 'non-veg' },
  { id: 'chicken-65', name: 'Chicken 65', serving: '1 serving (100 g)', kcal: 250, protein: 20 , diet: 'non-veg' },
  { id: 'chicken-biryani', name: 'Chicken biryani', serving: '1 cup (200 g)', kcal: 400, protein: 18, keywords: ['biriyani'] , diet: 'non-veg' },
  { id: 'veg-biryani', name: 'Veg biryani', serving: '1 cup (200 g)', kcal: 320, protein: 8, keywords: ['vegetable biryani'] },
  { id: 'beef-fry', name: 'Kerala beef fry', serving: '1 serving (100 g)', kcal: 280, protein: 24, keywords: ['beef ularthiyathu'] , diet: 'non-veg' },
  { id: 'egg', name: 'Boiled egg', serving: '1 large egg (50 g)', kcal: 78, protein: 6.3, keywords: ['motta'] , diet: 'non-veg' },
  { id: 'egg-omelette', name: 'Egg omelette', serving: '2-egg omelette (120 g)', kcal: 210, protein: 13, keywords: ['omelet'] , diet: 'non-veg' },
  { id: 'egg-curry', name: 'Egg curry', serving: '1 egg with gravy (150 g)', kcal: 150, protein: 8, keywords: ['mutta curry'] , diet: 'non-veg' },
  { id: 'paneer-curry', name: 'Paneer curry', serving: '1 cup (150 g)', kcal: 280, protein: 14 },
  { id: 'curd', name: 'Curd', serving: '1 cup (150 g)', kcal: 90, protein: 5, keywords: ['yogurt', 'dahi', 'thayir'] },
  { id: 'buttermilk', name: 'Buttermilk', serving: '1 glass (200 ml)', kcal: 40, protein: 2, keywords: ['mor', 'chaas', 'majjige'] },
  { id: 'milk', name: 'Full-fat milk', serving: '1 glass (200 ml)', kcal: 130, protein: 6.4, keywords: ['paal'] },
  { id: 'filter-coffee', name: 'Filter coffee', serving: '1 tumbler (150 ml)', kcal: 80, protein: 2.5, keywords: ['kaapi'] },
  { id: 'tea', name: 'Tea with milk & sugar', serving: '1 cup (150 ml)', kcal: 70, protein: 2, keywords: ['chai'] },
  { id: 'ragi-malt', name: 'Ragi malt', serving: '1 glass (200 ml)', kcal: 130, protein: 3.5, keywords: ['ragi porridge', 'kanji'] },
  { id: 'banana', name: 'Banana', serving: '1 medium (120 g)', kcal: 105, protein: 1.2, keywords: ['pazham', 'robusta'] },
  { id: 'papadam', name: 'Papadam', serving: '1 piece (15 g)', kcal: 60, protein: 1.2, keywords: ['appalam', 'pappadam'] },
  { id: 'pickle', name: 'Mango pickle', serving: '1 tsp (5 g)', kcal: 15, protein: 0.2, keywords: ['achar', 'uppillittathu'] },
  { id: 'ragi-mudde', name: 'Ragi mudde', serving: '1 mudde (120 g)', kcal: 250, protein: 6, keywords: ['ragi ball', 'mudde', 'ragi mudde'] },
  { id: 'jolada-roti', name: 'Jolada roti (jowar roti)', serving: '1 roti (60 g)', kcal: 150, protein: 4.5, keywords: ['jowar roti', 'bajra roti', 'jola rotti'] },
  { id: 'akki-rotti', name: 'Akki rotti (rice roti)', serving: '1 rotti (80 g)', kcal: 180, protein: 3, keywords: ['akki roti', 'rice rotti'] },
  { id: 'ragi-rotti', name: 'Ragi rotti', serving: '1 rotti (70 g)', kcal: 150, protein: 3.5, keywords: ['ragi roti', 'finger millet rotti'] },
  { id: 'neer-dosa', name: 'Neer dosa', serving: '1 dosa (60 g)', kcal: 100, protein: 1.5, keywords: ['neer dose'] },
  { id: 'mysore-masala-dosa', name: 'Mysore masala dosa', serving: '1 dosa (160 g)', kcal: 280, protein: 6, keywords: ['mysore dose'] },
  { id: 'thatte-idli', name: 'Thatte idli', serving: '1 idli (80 g)', kcal: 90, protein: 3, keywords: ['plate idli', 'davangere idli'] },
  { id: 'rava-idli', name: 'Rava idli', serving: '1 idli (50 g)', kcal: 65, protein: 2, keywords: ['semolina idli'] },
  { id: 'bisi-bele-bath', name: 'Bisi bele bath', serving: '1 cup (200 g)', kcal: 280, protein: 8, keywords: ['bisibelebath', 'bisi bele huliyanna'] },
  { id: 'vangi-bath', name: 'Vangi bath', serving: '1 cup (200 g)', kcal: 300, protein: 5.5, keywords: ['brinjal rice', 'vangi bhaat'] },
  { id: 'kesari-bath', name: 'Kesari bath', serving: '1 cup (150 g)', kcal: 280, protein: 3, keywords: ['sweet upma', 'kesari bhath'] },
  { id: 'obbattu', name: 'Obbattu (holige)', serving: '1 piece (80 g)', kcal: 230, protein: 4, keywords: ['holige', 'puran poli', 'bobbatlu'] },
  { id: 'mysore-pak', name: 'Mysore pak', serving: '1 piece (30 g)', kcal: 150, protein: 1.5 },
  { id: 'dharwad-peda', name: 'Dharwad peda', serving: '1 piece (30 g)', kcal: 120, protein: 2 },
  { id: 'haalbai', name: 'Haalbai', serving: '1 piece (60 g)', kcal: 210, protein: 3, keywords: ['halbai', 'milk sweet'] },
  { id: 'mangalore-buns', name: 'Mangalore buns', serving: '1 bun (60 g)', kcal: 190, protein: 3, keywords: ['bun', 'banana poori'] },
  { id: 'goli-baje', name: 'Goli baje', serving: '1 piece (40 g)', kcal: 110, protein: 2, keywords: ['mangalore bajji', 'goli bajje'] },
  { id: 'aloo-bonda', name: 'Aloo bonda', serving: '1 piece (50 g)', kcal: 140, protein: 2.5, keywords: ['bonda'] },
  { id: 'nucchina-unde', name: 'Nucchina unde', serving: '2 pieces (80 g)', kcal: 120, protein: 7, keywords: ['steamed lentil dumplings', 'nuchinunde'] },
  { id: 'avare-bele', name: 'Avare bele curry', serving: '1 cup (150 g)', kcal: 200, protein: 12, keywords: ['field beans', 'mochai', 'avarai'] },
  { id: 'majjige-huli', name: 'Majjige huli', serving: '1 cup (150 g)', kcal: 130, protein: 4, keywords: ['buttermilk curry', 'kadhi'] },
  { id: 'tambli', name: 'Tambli', serving: '1 cup (150 ml)', kcal: 60, protein: 2, keywords: ['tambuli', 'yogurt curry'] },
  { id: 'soppu-palya', name: 'Soppu palya (greens)', serving: '1 cup (120 g)', kcal: 100, protein: 3.5, keywords: ['spinach', 'palak', 'keerai'] },
  { id: 'donne-biryani', name: 'Donne biryani', serving: '1 cup (200 g)', kcal: 380, protein: 17, keywords: ['military biryani', 'bengaluru biryani'] , diet: 'non-veg' },
  { id: 'kori-rotti', name: 'Kori rotti', serving: '1 serving (200 g)', kcal: 320, protein: 14, keywords: ['chicken rotti'] , diet: 'non-veg' },
  { id: 'pandi-curry', name: 'Coorg pandi curry', serving: '1 serving (100 g)', kcal: 300, protein: 22, keywords: ['pork curry', 'coorg pork'] , diet: 'non-veg' },
  { id: 'gojju', name: 'Gojju', serving: '2 tbsp (40 g)', kcal: 45, protein: 1, keywords: ['sweet sour curry', 'tomato gojju'] },
]

export const POPULAR_FOOD_IDS = [
  'idli',
  'dosa',
  'masala-dosa',
  'curd-rice',
  'sambar',
  'chicken-curry',
  'egg',
  'filter-coffee',
]

export function getFoodById(id: string, extra: Food[] = []): Food | undefined {
  return FOODS.find((f) => f.id === id) ?? extra.find((f) => f.id === id)
}

export function searchFoods(query: string, limit = 8, extra: Food[] = [], diet: DietFilter = 'all'): Food[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const scored: { food: Food; score: number }[] = []
  for (const food of [...FOODS, ...extra]) {
    if (!matchesDiet(food, diet)) continue
    const name = food.name.toLowerCase()
    const keys = [name, ...(food.keywords ?? []).map((k) => k.toLowerCase())]
    let best = Infinity
    for (const k of keys) {
      if (k === q) best = Math.min(best, 0)
      else if (k.startsWith(q)) best = Math.min(best, 1)
      else if (k.split(/[\s(]+/).some((w) => w.startsWith(q))) best = Math.min(best, 2)
      else if (k.includes(q)) best = Math.min(best, 3)
    }
    if (best < Infinity) scored.push({ food, score: best })
  }
  scored.sort((a, b) => a.score - b.score || a.food.name.localeCompare(b.food.name))
  return scored.slice(0, limit).map((s) => s.food)
}
