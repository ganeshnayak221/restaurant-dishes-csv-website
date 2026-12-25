import { baseDishName, dishView, dishes, getMenu, isOpenNow, restaurantView, restaurants } from './data'
import { etaFor } from './geo'
import { ALLERGEN_FREE_LABEL, ALLERGEN_LABEL, DIET_LABEL, inr, titleCase } from './labels'
import { checkFacts, dishFacts, stricterDiet } from './safety'
import { formatHours, istMinutesNow } from './time'
import {
  ALLERGENS,
  CITIES,
  type Allergen,
  type City,
  type Cuisine,
  type Diet,
  type Dish,
  type DishView,
  type Preferences,
  type Restaurant,
  type RestaurantView,
} from './types'

export const LARGE_ORDER_LIMIT = 2000

export interface GenieContext {
  dishTerm?: string
  restaurantId?: string
}

/** Structured intent produced by the AI interpreter. Every field is validated before it reaches the engine. */
export interface GenieIntent {
  city: City | null
  cuisine: Cuisine | null
  dishTerm: string | null
  restaurantId: string | null
  diet: Diet | null
  avoid: Allergen[]
  budget: number | null
  etaMax: number | null
  heat: 'spicy' | 'mild' | 'light' | null
  quantity: number | null
}

export type GenieEngine = 'ai' | 'rules'

/** One earlier message in the chat thread, oldest first. */
export interface GenieHistoryTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface GenieRequest {
  message: string
  preferences: Preferences
  context?: GenieContext
  intent?: GenieIntent
  history?: GenieHistoryTurn[]
}

export type ChipTone = 'city' | 'diet' | 'allergen' | 'budget' | 'eta' | 'spice' | 'cuisine' | 'dish' | 'quantity'

export interface GenieChip {
  label: string
  value: string
  tone: ChipTone
}

export interface GenieClarify {
  question: string
  options: { label: string; prompt: string }[]
}

export interface GenieBlocked {
  title: string
  detail: string
}

export interface GeniePick {
  restaurant: RestaurantView
  dishes: DishView[]
  primaryDishId: string
  quantity: number
  total: number
  etaMinutes: number
  largeOrder: boolean
}

export interface GenieResponse {
  reply: string
  chips: GenieChip[]
  clarify: GenieClarify | null
  blocked: GenieBlocked | null
  pick: GeniePick | null
  alsoConsider: RestaurantView[]
  engine?: GenieEngine
}

interface ParsedMessage {
  city?: City
  cuisine?: Cuisine
  dishTerm?: string
  restaurant?: Restaurant
  restaurantNote?: string
  diet?: Diet
  avoid: Allergen[]
  budget?: number
  etaMax?: number
  spicy: boolean
  mild: boolean
  light: boolean
  quantity?: number
}

interface PoolItem {
  dish: Dish
  restaurant: Restaurant
  view: DishView
  eta: number
}

/**
 * Every trailing phrase of every dish name, so "chicken biryani" matches "Hyderabadi Chicken Biryani"
 * and "biryani" matches them all. Longest match wins, so specific orders beat category words.
 */
function dishSuffixes(name: string): string[] {
  const words = baseDishName(name).toLowerCase().split(/\s+/)
  return words.map((_, start) => words.slice(start).join(' '))
}

const DISH_TERMS = [...new Set(dishes.flatMap((dish) => dishSuffixes(dish.name)))].sort((a, b) => b.length - a.length)

const CUISINE_PATTERNS: [Cuisine, RegExp][] = [
  ['South Indian', /\bsouth[- ]indian\b|\budupi\b|\bchettinad\b/],
  ['North Indian', /\bnorth[- ]indian\b|\bmughlai\b|\bpunjabi\b/],
  ['Chinese', /\bchinese\b|\bindo[- ]chinese\b/],
  ['Biryani', /\bbir(?:y|iy)ani\b/],
  ['Street Food', /\bstreet[- ]food\b|\bchaat\b/],
  ['Healthy', /\bhealthy\b|\bsalad\b|\bclean eating\b/],
  ['Desserts', /\bdesserts?\b|\bsweets?\b|\bmithai\b/],
  ['Seafood', /\bseafood\b|\bcoastal\b/],
]

const ALLERGEN_WORDS: Record<Allergen, string> = {
  peanut: 'peanuts?|groundnuts?',
  dairy: 'dairy|milk|ghee',
  shellfish: 'shellfish|shell ?fish|prawns?|shrimp',
  egg: 'eggs?',
  tree_nut: 'tree ?nuts?|cashews?|almonds?|pistachios?',
  gluten: 'gluten|wheat',
  soy: 'soy|soya|soybean',
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  twelve: 12,
  dozen: 12,
}
const NUMBER_PATTERN = Object.keys(NUMBER_WORDS).join('|')

const CLARIFY_PROMPTS: [string, Cuisine][] = [
  ['South Indian', 'South Indian'],
  ['North Indian', 'North Indian'],
  ['Chinese', 'Chinese'],
  ['Biryani', 'Biryani'],
  ['Street Food', 'Street Food'],
  ['Desserts', 'Desserts'],
]

const CLARIFY_SENTENCES: Record<Cuisine, string> = {
  'South Indian': 'I feel like South Indian',
  'North Indian': 'I feel like North Indian',
  Chinese: 'I feel like Chinese',
  Biryani: 'I feel like biryani',
  'Street Food': 'I feel like street food',
  Healthy: 'Something healthy',
  Desserts: 'Something sweet',
  Seafood: 'I feel like seafood',
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function toQuantity(token: string): number | undefined {
  const value = NUMBER_WORDS[token] ?? Number(token)
  if (!Number.isFinite(value)) return undefined
  const quantity = Math.floor(value)
  return quantity >= 1 && quantity <= 50 ? quantity : undefined
}

function findDishTerm(lower: string): string | undefined {
  for (const term of DISH_TERMS) {
    if (new RegExp(`(?:^|[^a-z])${escapeRegExp(term)}s?(?=$|[^a-z])`).test(lower)) return term
  }
  return undefined
}

function parseAvoid(lower: string): Allergen[] {
  const hits = new Set<Allergen>()
  for (const allergen of ALLERGENS) {
    const words = ALLERGEN_WORDS[allergen]
    const patterns = [
      new RegExp(`\\b(?:no|without|skip|avoid|free of|free from|hold the)\\s+(?:the\\s+|any\\s+)?(?:${words})\\b`),
      new RegExp(`\\b(?:${words})[- ]free\\b`),
      new RegExp(`\\ballergic\\s+to\\s+(?:${words})\\b`),
      new RegExp(`\\b(?:${words})\\s+allerg(?:y|ies)\\b`),
    ]
    if (patterns.some((pattern) => pattern.test(lower))) hits.add(allergen)
  }
  if (/\b(?:no|without|skip|avoid|free of)\s+nuts?\b|\bnut[- ]free\b|\ballergic\s+to\s+nuts?\b/.test(lower)) {
    hits.add('peanut')
    hits.add('tree_nut')
  }
  return ALLERGENS.filter((allergen) => hits.has(allergen))
}

function parseDiet(lower: string): Diet | undefined {
  if (/\bjain\b/.test(lower)) return 'jain'
  if (/\bvegan\b/.test(lower)) return 'veg'
  if (/\bvegetarian\b|\bveg\b/.test(lower)) return 'veg'
  if (/\beggetarian\b/.test(lower)) return 'eggetarian'
  if (/\bnon[- ]?veg(?:etarian)?\b/.test(lower)) return 'nonveg'
  return undefined
}

function parseBudget(lower: string): number | undefined {
  const unitGuard = '(?!\\s*(?:min|mins|minute|minutes|km|kms|%))'
  const match =
    lower.match(
      new RegExp(
        `(?:under|below|less than|up to|upto|max(?:imum)?|budget(?: of| is)?|within|<=)\\s*(?:₹|rs\\.?|inr)?\\s*(\\d[\\d,]*)${unitGuard}`,
      ),
    ) ?? lower.match(/(?:₹|rs\.?|inr)\s*(\d[\d,]*)/)
  if (!match) return undefined
  const value = Number(match[1].replace(/,/g, ''))
  return Number.isFinite(value) && value > 0 ? value : undefined
}

function parseQuantity(lower: string): number | undefined {
  const forMatch = lower.match(
    new RegExp(`\\bfor\\s+(\\d+|${NUMBER_PATTERN})\\b(?:\\s+(?:people|persons?|adults?|of us))?`),
  )
  if (forMatch) return toQuantity(forMatch[1])

  const leadMatch = lower.match(/^\s*(?:order|add|get|get me|give me|send)?\s*(\d+)\s+(?=[a-z])/)
  if (leadMatch) return toQuantity(leadMatch[1])

  const followMatch = lower.match(
    new RegExp(`\\b(?:make (?:it|that)|i want|i need|give me|get me|order)\\s+(\\d+|${NUMBER_PATTERN})\\b`),
  )
  if (followMatch) return toQuantity(followMatch[1])
  return undefined
}

function findRestaurant(lower: string, city: City): { restaurant?: Restaurant; note?: string } {
  const exact = restaurants.find((restaurant) => lower.includes(restaurant.name.toLowerCase()))
  if (exact) {
    return { restaurant: exact }
  }
  const fromMatch = lower.match(/\bfrom\s+([a-z0-9][a-z0-9 ]*)/)
  if (!fromMatch) return {}
  const phrase = fromMatch[1]
    .replace(/\b(whatever|anything|please|today|and)\b.*/, '')
    .replace(/[^a-z0-9 ]/g, '')
    .trim()
  if (!phrase) return {}
  const base = phrase.replace(/\s*\d+\s*$/, '').trim()
  const candidates = restaurants.filter((restaurant) => {
    const nameBase = restaurant.name.toLowerCase().replace(/\s*\d+\s*$/, '').trim()
    return nameBase === base || restaurant.name.toLowerCase().startsWith(`${base} `)
  })
  if (!candidates.length) return {}
  const ranked = [...candidates].sort((a, b) => {
    const openDiff = Number(isOpenNow(b)) - Number(isOpenNow(a))
    if (openDiff) return openDiff
    const cityDiff = Number(b.city === city) - Number(a.city === city)
    return cityDiff || b.rating - a.rating
  })
  const best = ranked[0]
  return {
    restaurant: best,
    note: `"${titleCase(phrase)}" isn't listed exactly, so I went with the closest kitchen name — ${best.name} in ${best.city}.`,
  }
}

function parseMessage(lower: string, city: City): ParsedMessage {
  const cityMatch = lower.match(new RegExp(`\\b(${CITIES.join('|')})\\b`, 'i'))
  const { restaurant, note } = findRestaurant(lower, city)

  // A kitchen's name is data, not a request: "Spice House" must never read as "spicy".
  let signals = lower
  if (restaurant) {
    signals = signals.replace(restaurant.name.toLowerCase(), ' ')
    const fromClause = lower.match(/\bfrom\s+[a-z0-9][a-z0-9 ]*/)
    if (fromClause) signals = signals.replace(fromClause[0], ' ')
  }

  const cuisine = CUISINE_PATTERNS.find(([, pattern]) => pattern.test(signals))?.[0]
  const mild = /\b(?:light|mild|less spicy|not spicy|no spice|low spice)\b/.test(signals)
  const spicy = !mild && /\b(?:spicy|spice|hot|fiery)\b/.test(signals)
  const etaMatch = signals.match(/(\d+)\s*(?:min|mins|minute|minutes)\b/)
  return {
    city: cityMatch ? (titleCase(cityMatch[1]) as City) : undefined,
    cuisine,
    dishTerm: findDishTerm(signals),
    restaurant,
    restaurantNote: note,
    diet: parseDiet(signals),
    avoid: parseAvoid(signals),
    budget: parseBudget(signals),
    etaMax: etaMatch ? Number(etaMatch[1]) : undefined,
    spicy,
    mild,
    light: /\blight\b/.test(signals),
    quantity: parseQuantity(signals),
  }
}

function parsedFromIntent(intent: GenieIntent): ParsedMessage {
  const restaurant = intent.restaurantId
    ? restaurants.find((item) => item.id === intent.restaurantId)
    : undefined
  return {
    city: intent.city ?? undefined,
    cuisine: intent.cuisine ?? undefined,
    dishTerm: intent.dishTerm ?? undefined,
    restaurant,
    diet: intent.diet ?? undefined,
    avoid: intent.avoid,
    budget: intent.budget ?? undefined,
    etaMax: intent.etaMax ?? undefined,
    spicy: intent.heat === 'spicy',
    mild: intent.heat === 'mild' || intent.heat === 'light',
    light: intent.heat === 'light',
    quantity: intent.quantity ?? undefined,
  }
}

function uniqueReasons(menu: Dish[], rules: Pick<Preferences, 'diet' | 'allergens'>): string[] {
  return [...new Set(menu.flatMap((dish) => checkFacts(dishFacts(dish), rules).reasons))]
}

function joinReasons(reasons: string[]): string {
  if (!reasons.length) return 'has nothing that fits'
  if (reasons.length === 1) return reasons[0]
  return `${reasons.slice(0, -1).join(', ')} or ${reasons[reasons.length - 1]}`
}

const DIET_WORDS: Record<Diet, string> = {
  nonveg: 'anything',
  eggetarian: 'eggetarian',
  veg: 'vegetarian',
  jain: 'Jain',
}

const CUISINE_WORDS: Record<Cuisine, string> = {
  'South Indian': 'South Indian',
  'North Indian': 'North Indian',
  Chinese: 'Chinese',
  Biryani: 'biryani',
  'Street Food': 'street food',
  Healthy: 'healthy',
  Desserts: 'dessert',
  Seafood: 'seafood',
}

function rulesPhrase(rules: Pick<Preferences, 'diet' | 'allergens'>): string {
  const parts: string[] = []
  if (rules.diet !== 'nonveg') parts.push(`${DIET_WORDS[rules.diet]} only`)
  if (rules.allergens.length) {
    parts.push(`free of ${rules.allergens.map((allergen) => ALLERGEN_LABEL[allergen].toLowerCase()).join(' and ')}`)
  }
  return parts.length ? parts.join(', ') : 'no diet or allergen filters'
}

export function runGenie(request: GenieRequest, now: Date = new Date()): GenieResponse {
  const message = request.message.trim()
  const lower = message.toLowerCase()
  const minutes = istMinutesNow(now)
  const prefs = request.preferences
  const parsed = request.intent ? parsedFromIntent(request.intent) : parseMessage(lower, prefs.city)
  const context = request.context

  let city: City = parsed.city ?? prefs.city
  const diet: Diet = parsed.diet ? stricterDiet(prefs.diet, parsed.diet) : prefs.diet
  const avoid = [
    ...new Set<Allergen>([
      ...prefs.allergens,
      ...parsed.avoid,
      ...(/\bvegan\b/.test(lower) ? (['dairy', 'egg'] as Allergen[]) : []),
    ]),
  ]
  const rules = { diet, allergens: avoid }
  const quantity = parsed.quantity ?? 1

  let dishTerm = parsed.dishTerm
  let restaurant = parsed.restaurant
  let restaurantNote = parsed.restaurantNote

  const standaloneQuantity =
    parsed.quantity !== undefined &&
    !parsed.dishTerm &&
    !parsed.cuisine &&
    !parsed.restaurant &&
    parsed.budget === undefined &&
    parsed.etaMax === undefined &&
    !parsed.spicy &&
    !parsed.mild &&
    !parsed.light &&
    !parsed.diet &&
    !parsed.avoid.length

  const followUp = standaloneQuantity && Boolean(context?.dishTerm)
  if (followUp && context) {
    dishTerm = context.dishTerm!.toLowerCase()
    const previous = context.restaurantId ? restaurants.find((item) => item.id === context.restaurantId) : undefined
    if (previous && isOpenNow(previous, minutes)) {
      restaurant = previous
      city = previous.city as City
      restaurantNote = undefined
    }
  }

  const chips: GenieChip[] = [{ label: 'City', value: city, tone: 'city' }]
  if (diet !== 'nonveg') chips.push({ label: 'Diet', value: DIET_LABEL[diet], tone: 'diet' })
  for (const allergen of avoid) chips.push({ label: 'Avoid', value: ALLERGEN_LABEL[allergen], tone: 'allergen' })
  if (parsed.budget !== undefined) {
    chips.push({
      label: quantity > 1 ? 'Per plate' : 'Budget',
      value: `≤ ${inr(parsed.budget)}`,
      tone: 'budget',
    })
  }
  if (parsed.etaMax !== undefined) chips.push({ label: 'Arrives', value: `≤ ${parsed.etaMax} min`, tone: 'eta' })
  if (parsed.cuisine) chips.push({ label: 'Cuisine', value: parsed.cuisine, tone: 'cuisine' })
  if (parsed.spicy) chips.push({ label: 'Heat', value: 'Spicy · 4–5 of 5', tone: 'spice' })
  else if (parsed.light) chips.push({ label: 'Style', value: 'Light · mild', tone: 'spice' })
  else if (parsed.mild) chips.push({ label: 'Heat', value: 'Mild · up to 2 of 5', tone: 'spice' })
  if (dishTerm) chips.push({ label: 'Dish', value: titleCase(dishTerm), tone: 'dish' })
  if (quantity > 1) chips.push({ label: 'Quantity', value: `${quantity} ×`, tone: 'quantity' })

  const openInCity = restaurants.filter((item) => item.city === city && isOpenNow(item, minutes))

  function collect(
    scope: Restaurant[],
    options: {
      dishTerm?: string
      cuisine?: Cuisine
      spicy?: boolean
      mild?: boolean
      etaMax?: number
      budget?: number
    },
  ): PoolItem[] {
    const items: PoolItem[] = []
    for (const candidate of scope) {
      for (const dish of getMenu(candidate.id)) {
        if (!checkFacts(dishFacts(dish), rules).safe) continue
        if (options.cuisine && candidate.cuisine !== options.cuisine) continue
        if (options.dishTerm && !baseDishName(dish.name).toLowerCase().includes(options.dishTerm)) continue
        if (options.spicy && dish.spice_level < 3) continue
        if (options.mild && dish.spice_level > 2) continue
        if (options.budget !== undefined && dish.price > options.budget) continue
        const eta = etaFor(dish.prep_minutes, candidate, candidate.city)
        if (options.etaMax !== undefined && eta > options.etaMax) continue
        items.push({ dish, restaurant: candidate, view: dishView(dish, candidate, minutes), eta })
      }
    }
    return items
  }

  function score(item: PoolItem): number {
    return item.dish.rating * 10 + item.restaurant.rating * 4 - item.eta * 0.05 - item.dish.price * 0.004
  }

  function buildPick(items: PoolItem[], qty: number, totalCap?: number): GeniePick | null {
    if (!items.length) return null
    const ranked = [...items].sort((a, b) => score(b) - score(a))
    const primary = ranked[0]
    const seenNames = new Set([baseDishName(primary.dish.name)])
    const sameKitchen: PoolItem[] = []
    let total = primary.view.price * qty
    for (const item of ranked) {
      if (item.restaurant.id !== primary.restaurant.id) continue
      const base = baseDishName(item.dish.name)
      if (seenNames.has(base)) continue
      // Extras must never push the order past the diner's budget.
      if (totalCap !== undefined && total + item.view.price > totalCap) continue
      seenNames.add(base)
      sameKitchen.push(item)
      total += item.view.price
      if (sameKitchen.length === 2) break
    }
    const chosen = [primary, ...sameKitchen]
    const dishViews = chosen.map((item) => item.view)
    const etaMinutes = Math.max(...dishViews.map((view) => view.etaMinutes))
    return {
      restaurant: restaurantView(primary.restaurant, minutes),
      dishes: dishViews,
      primaryDishId: primary.dish.id,
      quantity: qty,
      total,
      etaMinutes,
      largeOrder: total > LARGE_ORDER_LIMIT,
    }
  }

  function otherKitchens(items: PoolItem[], excludeId: string, limit = 4): RestaurantView[] {
    const bestByKitchen = new Map<string, PoolItem>()
    for (const item of items) {
      if (item.restaurant.id === excludeId) continue
      const current = bestByKitchen.get(item.restaurant.id)
      if (!current || score(item) > score(current)) bestByKitchen.set(item.restaurant.id, item)
    }
    return [...bestByKitchen.values()]
      .sort((a, b) => score(b) - score(a))
      .slice(0, limit)
      .map((item) => restaurantView(item.restaurant, minutes))
  }

  function emptyResponse(reply: string, clarify: GenieClarify | null = null): GenieResponse {
    return { reply, chips, clarify, blocked: null, pick: null, alsoConsider: [] }
  }

  /** 1. The request carries no usable signal yet. */
  const vague =
    !parsed.cuisine &&
    !dishTerm &&
    !restaurant &&
    parsed.budget === undefined &&
    parsed.etaMax === undefined &&
    !parsed.spicy &&
    !parsed.mild &&
    !parsed.light &&
    !parsed.diet &&
    !parsed.avoid.length &&
    parsed.quantity === undefined

  if (vague) {
    const options = CLARIFY_PROMPTS.filter(([, cuisine]) => openInCity.some((item) => item.cuisine === cuisine)).map(
      ([label, cuisine]) => ({ label, prompt: CLARIFY_SENTENCES[cuisine] }),
    )
    if (!options.length) {
      return emptyResponse(`No kitchens are open in ${city} right now. Try again during kitchen hours.`)
    }
    const ruleLine = rulesPhrase(rules)
    return emptyResponse(
      `I can work with that. What are you in the mood for? I'll match it to ${ruleLine === 'no diet or allergen filters' ? 'your menu' : ruleLine}.`,
      {
        question: 'Which direction should I go?',
        options,
      },
    )
  }

  /** 2. "Make it two" with nothing to double. */
  if (standaloneQuantity && !followUp) {
    const safePool = collect(openInCity, {})
    const ranked = [...safePool].sort((a, b) => score(b) - score(a))
    const seen = new Set<string>()
    const options: GenieClarify['options'] = []
    for (const item of ranked) {
      const base = baseDishName(item.dish.name)
      if (seen.has(base)) continue
      seen.add(base)
      options.push({ label: `${quantity} × ${base}`, prompt: `${quantity} ${base.toLowerCase()}` })
      if (options.length === 3) break
    }
    return emptyResponse(
      `Happy to set the quantity to ${quantity}. Which dish should I double up? Pick one below, or name a dish.`,
      { question: `What should I make it ${quantity} of?`, options },
    )
  }

  /** 3. A named kitchen that isn't taking orders. */
  if (restaurant && !isOpenNow(restaurant, minutes)) {
    const preferred = collect(openInCity, { cuisine: parsed.cuisine })
    const fallbackPool = preferred.length ? preferred : collect(openInCity, {})
    const pick = buildPick(fallbackPool, 1)
    const blocked: GenieBlocked = {
      title: `${restaurant.name} is closed right now`,
      detail: `${restaurant.name} lists its hours as ${formatHours(restaurant.open_hours)} and isn't accepting orders at the moment.`,
    }
    return {
      reply: `${restaurantNote ? `${restaurantNote} ` : ''}${restaurant.name} is closed right now, so I checked what else is open in ${city}.`,
      chips,
      clarify: null,
      blocked,
      pick,
      alsoConsider: pick ? otherKitchens(fallbackPool, pick.restaurant.id) : [],
    }
  }

  /** 4. Search the open kitchens. */
  const scope = restaurant ? [restaurant] : openInCity
  const pool = collect(scope, {
    dishTerm,
    cuisine: parsed.cuisine,
    spicy: parsed.spicy,
    mild: parsed.mild || parsed.light,
    etaMax: parsed.etaMax,
    budget: parsed.budget,
  })

  if (pool.length) {
    const budgetCap = parsed.budget !== undefined ? parsed.budget * quantity : undefined
    const pick = buildPick(pool, quantity, budgetCap)!
    const alsoConsider = otherKitchens(pool, pick.restaurant.id)
    const primary = pick.dishes[0]

    const parts: string[] = []
    if (diet !== 'nonveg') parts.push(DIET_WORDS[diet])
    for (const allergen of avoid) parts.push(ALLERGEN_FREE_LABEL[allergen])
    if (parsed.spicy) parts.push('spicy (4–5 heat)')
    else if (parsed.mild || parsed.light) parts.push('mild')
    if (parsed.budget !== undefined) {
      parts.push(quantity > 1 ? `under ${inr(parsed.budget)} a plate` : `under ${inr(parsed.budget)}`)
    }
    if (parsed.etaMax !== undefined) parts.push(`within ${parsed.etaMax} min`)
    if (dishTerm && !followUp) parts.push(`“${titleCase(dishTerm)}”`)

    const lead = restaurantNote
      ? `${restaurantNote} `
      : followUp
        ? `Setting it to ${quantity} from ${pick.restaurant.name}. `
        : ''

    const place = restaurant ? `at ${restaurant.name} in ${restaurant.city}` : `in ${city}`
    let reply =
      `${lead}${pool.length} dish${pool.length === 1 ? '' : 'es'} ${place}` +
      `${parts.length ? ` matching ${parts.join(' · ')}` : ' on the menu right now'}. ` +
      `Top pick: ${primary.name} at ${pick.restaurant.name} — ${inr(primary.price)}, rated ${primary.rating.toFixed(1)}, about ${primary.etaMinutes} min to your door.`

    if (quantity > 1) {
      reply += ` Set for ${quantity}, ${inr(pick.total)} for the order.`
    }
    if (pick.largeOrder) {
      reply += ` That total is above ${inr(LARGE_ORDER_LIMIT)}, so confirm the full amount before anything is placed.`
    }

    return { reply, chips, clarify: null, blocked: null, pick, alsoConsider }
  }

  /** 5. Nothing came back — work out exactly why, then offer a safe alternative. */
  const cityKitchens = restaurants.filter((item) => item.city === city)
  const requestedAll: { dish: Dish; restaurant: Restaurant }[] = []
  if (dishTerm) {
    for (const candidate of cityKitchens) {
      for (const dish of getMenu(candidate.id)) {
        if (baseDishName(dish.name).toLowerCase().includes(dishTerm)) {
          requestedAll.push({ dish, restaurant: candidate })
        }
      }
    }
  }

  let blocked: GenieBlocked

  if (restaurant) {
    const reasons = uniqueReasons(getMenu(restaurant.id), rules)
    blocked = {
      title: `${restaurant.name} has nothing that clears your rules`,
      detail: `${restaurant.name} is open, but every dish on its menu ${joinReasons(reasons)}. I haven't suggested anything from there.`,
    }
  } else if (dishTerm && requestedAll.length) {
    const sample = requestedAll[0].dish
    const reasons = checkFacts(dishFacts(sample), rules).reasons
    if (reasons.length) {
      const allergenLed = reasons.some((reason) => reason.startsWith('contains') || reason.startsWith('has unknown'))
      const detail = allergenLed
        ? `${sample.name} ${joinReasons(reasons)}, and your profile lists ${avoid
            .map((allergen) => ALLERGEN_LABEL[allergen].toLowerCase())
            .join(' and ')} as off-limits. It isn't on the table.`
        : `Your profile is set to ${DIET_LABEL[diet]}, and ${sample.name} ${joinReasons(reasons)}. Genie won't trade your diet for a menu item.`
      blocked = { title: `${titleCase(dishTerm)} is blocked by your profile`, detail }
    } else {
      blocked = {
        title: 'Nothing clears every rule at once',
        detail: `${titleCase(dishTerm)} exists in ${city}, but no version of it meets the heat, budget and timing limits in this request together.`,
      }
    }
  } else if (dishTerm) {
    blocked = {
      title: `${titleCase(dishTerm)} isn't in ${city}'s kitchens`,
      detail: `None of the ${cityKitchens.length} kitchens in ${city} list “${titleCase(dishTerm)}” on their menu right now.`,
    }
  } else if (parsed.cuisine) {
    const cuisine = parsed.cuisine
    const words = CUISINE_WORDS[cuisine]
    const kitchensInCity = cityKitchens.filter((item) => item.cuisine === cuisine)
    const openCuisineKitchens = scope.filter((item) => item.cuisine === cuisine)
    if (!kitchensInCity.length) {
      blocked = {
        title: `No ${words} kitchens in ${city}`,
        detail: `None of the ${cityKitchens.length} kitchens we list in ${city} cook ${words}.`,
      }
    } else if (!openCuisineKitchens.length) {
      blocked = {
        title: `No ${words} kitchens are open in ${city} right now`,
        detail: `Every ${words} kitchen in ${city} is outside its listed hours right now.`,
      }
    } else {
      const reasons = uniqueReasons(
        openCuisineKitchens.flatMap((item) => getMenu(item.id)),
        rules,
      )
      blocked = {
        title: `No ${words} dish clears your rules right now`,
        detail: `Every ${words} dish from open kitchens in ${city} ${joinReasons(reasons)}. I won't recommend one and hope for the best.`,
      }
    }
  } else {
    const tight: string[] = []
    if (parsed.spicy) tight.push('spicy (4–5 heat)')
    if (parsed.budget !== undefined) tight.push(`under ${inr(parsed.budget)}`)
    if (parsed.etaMax !== undefined) tight.push(`within ${parsed.etaMax} minutes`)
    blocked = {
      title: 'Nothing clears every rule at once',
      detail: `No open kitchen in ${city} has a dish that is ${tight.length ? tight.join(', ') : 'available'} and still fits ${rulesPhrase(rules)}.`,
    }
  }

  /** Alternatives: keep the diner's diet + allergen rules, drop everything else. */
  const preferredCuisine: Cuisine | undefined =
    parsed.cuisine ??
    (requestedAll.length ? (requestedAll[0].restaurant.cuisine as Cuisine) : undefined) ??
    (restaurant ? (restaurant.cuisine as Cuisine) : undefined)

  const altLimits = { budget: parsed.budget, etaMax: parsed.etaMax }
  let alternativePool = preferredCuisine ? collect(openInCity, { cuisine: preferredCuisine, ...altLimits }) : []
  if (!alternativePool.length) alternativePool = collect(openInCity, { ...altLimits })
  if (!alternativePool.length) alternativePool = preferredCuisine ? collect(openInCity, { cuisine: preferredCuisine }) : []
  if (!alternativePool.length) alternativePool = collect(openInCity, {})

  const pick = buildPick(alternativePool, 1, parsed.budget)
  const alsoConsider = pick ? otherKitchens(alternativePool, pick.restaurant.id) : []

  const reply = pick
    ? `${blocked.title}. I kept your rules (${rulesPhrase(rules)}) and found a safe alternative: ${pick.dishes[0].name} at ${pick.restaurant.name} in ${pick.restaurant.city}.`
    : `${blocked.title}. I couldn't find a safe alternative in ${city} that fits ${rulesPhrase(rules)} right now.`

  return { reply, chips, clarify: null, blocked, pick, alsoConsider }
}

/** Starter prompts: a mix of full orders, catalogue questions and plain chat. */
export const GENIE_STARTERS: { label: string; prompt: string }[] = [
  {
    label: 'Spicy, under ₹300, 30 min',
    prompt: 'Order something spicy under 300 that arrives in 30 minutes, no peanuts. I am vegetarian.',
  },
  { label: 'Chicken biryani for two', prompt: 'Chicken biryani for two' },
  { label: 'Best rated biryani in Pune', prompt: 'Which kitchen has the best rated biryani in Pune?' },
  { label: 'What is open right now?', prompt: 'What is open right now? Got anything good?' },
  { label: 'A dessert under ₹150', prompt: 'A dessert under 150' },
  { label: 'What can you do?', prompt: 'Hi! Who are you and what can you help me with?' },
]
