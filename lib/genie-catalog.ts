import { baseDishName, dishView, getMenu, isOpenNow, restaurants, restaurantView } from './data'
import { etaFor } from './geo'
import { ALLERGEN_FREE_LABEL, ALLERGEN_LABEL, DIET_LABEL, priceBand, spiceWord } from './labels'
import { checkFacts, dishFacts } from './safety'
import { CITIES, CUISINES, type Allergen, type Dish, type Preferences, type Restaurant } from './types'

export interface CatalogQuery {
  text?: string
  city?: string
  cuisine?: string
  restaurant?: string
  vegType?: 'veg' | 'egg' | 'nonveg'
  jainOnly?: boolean
  maxPrice?: number
  minRating?: number
  minSpice?: number
  maxSpice?: number
  openNow?: boolean
  maxEtaMinutes?: number
  sort?: 'rating' | 'price' | 'eta'
  limit?: number
}

export interface KitchenQuery {
  city?: string
  cuisine?: string
  text?: string
  openNow?: boolean
  minRating?: number
  maxEtaMinutes?: number
  sort?: 'rating' | 'eta'
  limit?: number
}

export interface CatalogDishRow {
  id: string
  name: string
  kitchen: string
  kitchenId: string
  city: string
  cuisine: string
  price: number
  rating: number
  heat: string
  veg: 'veg' | 'egg' | 'non-veg'
  jain: boolean
  allergens: string[]
  etaMinutes: number
  kitchenOpenNow: boolean
}

export interface CatalogKitchenRow {
  id: string
  name: string
  city: string
  cuisine: string
  rating: number
  openNow: boolean
  hours: string
  etaMinutes: string
  dishes: number
  hasVeg: boolean
  hasJain: boolean
  priceBand: string
}

function canonical<T extends string>(value: string | undefined, allowed: readonly T[]): T | undefined {
  if (!value) return undefined
  const wanted = value.trim().toLowerCase()
  return allowed.find((item) => item.toLowerCase() === wanted)
}

function clampNumber(value: number | undefined, min: number, max: number): number | undefined {
  if (value === undefined || !Number.isFinite(value)) return undefined
  return Math.min(Math.max(value, min), max)
}

function dishRow(dish: Dish, restaurant: Restaurant, minutes: number): CatalogDishRow {
  const view = dishView(dish, restaurant, minutes)
  return {
    id: view.id,
    name: view.name,
    kitchen: view.restaurantName,
    kitchenId: restaurant.id,
    city: view.city,
    cuisine: view.restaurantCuisine,
    price: view.price,
    rating: view.rating,
    heat: `${view.spiceLevel}/5 ${spiceWord(view.spiceLevel).toLowerCase()}`,
    veg: view.vegType === 'veg' ? 'veg' : view.vegType === 'egg' ? 'egg' : 'non-veg',
    jain: view.jainFriendly,
    allergens: Array.isArray(view.allergens)
      ? view.allergens.map((item) => ALLERGEN_LABEL[item as Allergen] ?? item)
      : ['unknown'],
    etaMinutes: view.etaMinutes,
    kitchenOpenNow: view.restaurantOpenNow,
  }
}

function kitchenRow(restaurant: Restaurant, minutes: number): CatalogKitchenRow {
  const view = restaurantView(restaurant, minutes)
  return {
    id: view.id,
    name: view.name,
    city: view.city,
    cuisine: view.cuisine,
    rating: view.rating,
    openNow: view.openNow,
    hours: view.openHours,
    etaMinutes: `${view.etaMin}-${view.etaMax} min`,
    dishes: view.dishCount,
    hasVeg: view.hasVeg,
    hasJain: view.hasJain,
    priceBand: priceBand(view.priceBand),
  }
}

export function describeRules(preferences: Pick<Preferences, 'diet' | 'allergens'>): string {
  const parts: string[] = []
  if (preferences.diet !== 'nonveg') parts.push(`${DIET_LABEL[preferences.diet]} only`)
  for (const allergen of preferences.allergens) parts.push(ALLERGEN_FREE_LABEL[allergen])
  return parts.length ? parts.join(', ') : 'no diet or allergen restrictions'
}

function textWords(text: string | undefined): string[] {
  if (!text) return []
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 1)
}

interface DishFilters {
  vegType?: 'veg' | 'egg' | 'nonveg'
  jainOnly?: boolean
  maxPrice?: number
  minRating?: number
  minSpice?: number
  maxSpice?: number
  maxEtaMinutes?: number
  words: string[]
  requireOpenNow: boolean
}

function buildDishFilters(query: CatalogQuery): DishFilters {
  return {
    vegType: query.vegType,
    jainOnly: query.jainOnly === true,
    maxPrice: clampNumber(query.maxPrice, 0, 100_000),
    minRating: clampNumber(query.minRating, 0, 5),
    minSpice: clampNumber(query.minSpice, 1, 5),
    maxSpice: clampNumber(query.maxSpice, 1, 5),
    maxEtaMinutes: clampNumber(query.maxEtaMinutes, 1, 240),
    words: textWords(query.text),
    requireOpenNow: query.openNow === true,
  }
}

function dishPasses(dish: Dish, restaurant: Restaurant, filters: DishFilters, openNow: boolean, eta?: number): boolean {
  if (filters.requireOpenNow && !openNow) return false
  if (filters.vegType && dish.veg_type !== filters.vegType) return false
  if (filters.jainOnly && !dish.jain_friendly) return false
  if (filters.maxPrice !== undefined && dish.price > filters.maxPrice) return false
  if (filters.minRating !== undefined && dish.rating < filters.minRating) return false
  if (filters.minSpice !== undefined && dish.spice_level < filters.minSpice) return false
  if (filters.maxSpice !== undefined && dish.spice_level > filters.maxSpice) return false
  if (filters.words.length) {
    const name = baseDishName(dish.name).toLowerCase()
    if (!filters.words.every((word) => name.includes(word))) return false
  }
  if (filters.maxEtaMinutes !== undefined) {
    const minutes = eta ?? etaFor(dish.prep_minutes, restaurant, restaurant.city)
    if (minutes > filters.maxEtaMinutes) return false
  }
  return true
}

function sortDishRows(rows: CatalogDishRow[], sort: CatalogQuery['sort']): CatalogDishRow[] {
  const mode = sort ?? 'rating'
  return rows.sort((a, b) => {
    if (mode === 'price') return a.price - b.price || b.rating - a.rating
    if (mode === 'eta') return a.etaMinutes - b.etaMinutes || b.rating - a.rating
    return b.rating - a.rating || a.etaMinutes - b.etaMinutes
  })
}

/** Searches every dish on every menu. Dishes that break the diner's table rules are never returned. */
export function searchDishes(query: CatalogQuery, preferences: Preferences, minutes: number) {
  const notes: string[] = []
  const city = canonical(query.city, CITIES)
  if (query.city && !city) notes.push(`"${query.city}" is not a city we serve. Cities: ${CITIES.join(', ')}.`)
  const cuisine = canonical(query.cuisine, CUISINES)
  if (query.cuisine && !cuisine) {
    notes.push(`"${query.cuisine}" is not one of our cuisines. Cuisines: ${CUISINES.join(', ')}.`)
  }

  const kitchenNeedle = query.restaurant?.trim().toLowerCase()
  const filters = buildDishFilters(query)
  const rules = { diet: preferences.diet, allergens: preferences.allergens }
  const limit = Math.round(clampNumber(query.limit, 1, 25) ?? 10)

  let matched = 0
  let hiddenByProfile = 0
  const rows: CatalogDishRow[] = []

  for (const restaurant of restaurants) {
    if (city && restaurant.city !== city) continue
    if (cuisine && restaurant.cuisine !== cuisine) continue
    if (kitchenNeedle && restaurant.id.toLowerCase() !== kitchenNeedle && !restaurant.name.toLowerCase().includes(kitchenNeedle)) {
      continue
    }
    const openNow = isOpenNow(restaurant, minutes)
    for (const dish of getMenu(restaurant.id)) {
      if (!dishPasses(dish, restaurant, filters, openNow)) continue
      if (!checkFacts(dishFacts(dish), rules).safe) {
        hiddenByProfile += 1
        continue
      }
      matched += 1
      rows.push(dishRow(dish, restaurant, minutes))
    }
  }

  sortDishRows(rows, query.sort)
  const dishesShown = rows.slice(0, limit)
  if (matched > dishesShown.length) {
    notes.push(`Showing top ${dishesShown.length} of ${matched} matches. Narrow with filters or raise limit.`)
  }

  return {
    rulesApplied: describeRules(preferences),
    matched,
    showing: dishesShown.length,
    hiddenByProfile,
    notes,
    dishes: dishesShown,
  }
}

/** Searches kitchens by city, cuisine, name, opening state, rating and delivery time. */
export function listKitchens(query: KitchenQuery, minutes: number) {
  const notes: string[] = []
  const city = canonical(query.city, CITIES)
  if (query.city && !city) notes.push(`"${query.city}" is not a city we serve. Cities: ${CITIES.join(', ')}.`)
  const cuisine = canonical(query.cuisine, CUISINES)
  if (query.cuisine && !cuisine) {
    notes.push(`"${query.cuisine}" is not one of our cuisines. Cuisines: ${CUISINES.join(', ')}.`)
  }
  const words = textWords(query.text)
  const minRating = clampNumber(query.minRating, 0, 5)
  const maxEta = clampNumber(query.maxEtaMinutes, 1, 240)
  const limit = Math.round(clampNumber(query.limit, 1, 25) ?? 10)

  const candidates = restaurants
    .map((restaurant) => ({ restaurant, view: restaurantView(restaurant, minutes) }))
    .filter(({ restaurant, view }) => {
      if (city && restaurant.city !== city) return false
      if (cuisine && restaurant.cuisine !== cuisine) return false
      if (words.length) {
        const haystack = `${restaurant.id} ${restaurant.name}`.toLowerCase()
        if (!words.every((word) => haystack.includes(word))) return false
      }
      if (query.openNow === true && !view.openNow) return false
      if (minRating !== undefined && view.rating < minRating) return false
      if (maxEta !== undefined && view.etaMin > maxEta) return false
      return true
    })

  if (query.sort === 'eta') {
    candidates.sort(
      (a, b) => Number(b.view.openNow) - Number(a.view.openNow) || a.view.etaMin - b.view.etaMin || b.view.rating - a.view.rating,
    )
  } else {
    candidates.sort(
      (a, b) => Number(b.view.openNow) - Number(a.view.openNow) || b.view.rating - a.view.rating || a.view.etaMin - b.view.etaMin,
    )
  }

  const shown = candidates.slice(0, limit).map(({ restaurant }) => kitchenRow(restaurant, minutes))
  if (candidates.length > shown.length) notes.push(`Showing top ${shown.length} of ${candidates.length} kitchens.`)

  return { matched: candidates.length, showing: shown.length, notes, kitchens: shown }
}

export interface MenuQuery {
  kitchen: string
  text?: string
  vegType?: 'veg' | 'egg' | 'nonveg'
  jainOnly?: boolean
  maxPrice?: number
  minRating?: number
  minSpice?: number
  maxSpice?: number
  sort?: 'rating' | 'price' | 'eta'
  limit?: number
}

/** One kitchen's full menu, with the diner's table rules applied. */
export function getKitchenMenu(query: MenuQuery, preferences: Preferences, minutes: number) {
  const needle = query.kitchen.trim().toLowerCase()
  let kitchen =
    restaurants.find((restaurant) => restaurant.id.toLowerCase() === needle) ??
    restaurants.find((restaurant) => restaurant.name.toLowerCase() === needle)

  if (!kitchen) {
    const candidates = restaurants.filter((restaurant) => restaurant.name.toLowerCase().includes(needle))
    if (candidates.length === 1) kitchen = candidates[0]
    else if (candidates.length > 1) {
      return {
        error: `"${query.kitchen}" matches ${candidates.length} kitchens. Ask the diner which one, or pass the kitchen id.`,
        candidates: candidates.slice(0, 10).map((item) => ({ id: item.id, name: item.name, city: item.city })),
      }
    }
  }
  if (!kitchen) {
    return { error: `No kitchen matches "${query.kitchen}". Use list_kitchens to find the right one.` }
  }

  const filters = buildDishFilters(query)
  const rules = { diet: preferences.diet, allergens: preferences.allergens }
  const openNow = isOpenNow(kitchen, minutes)
  const menu = getMenu(kitchen.id)
  let hiddenByProfile = 0
  const rows: CatalogDishRow[] = []
  for (const dish of menu) {
    if (!dishPasses(dish, kitchen, filters, openNow)) continue
    if (!checkFacts(dishFacts(dish), rules).safe) {
      hiddenByProfile += 1
      continue
    }
    rows.push(dishRow(dish, kitchen, minutes))
  }
  sortDishRows(rows, query.sort)
  const limit = Math.round(clampNumber(query.limit, 1, 30) ?? 25)
  const shown = rows.slice(0, limit)

  return {
    kitchen: kitchenRow(kitchen, minutes),
    rulesApplied: describeRules(preferences),
    totalOnMenu: menu.length,
    matched: rows.length,
    showing: shown.length,
    hiddenByProfile,
    dishes: shown,
  }
}
