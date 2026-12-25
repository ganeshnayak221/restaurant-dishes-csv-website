import rawDishes from '@/data/dishes.json'
import rawRestaurants from '@/data/restaurants.json'
import { etaFor } from './geo'
import { formatHours, istMinutesNow, withinHours } from './time'
import { CUISINES, type City, type Cuisine, type Dish, type DishView, type Restaurant, type RestaurantView } from './types'

export const restaurants = rawRestaurants as Restaurant[]
export const dishes = rawDishes as Dish[]

export const CUISINE_IMAGE: Record<Cuisine, string> = {
  'South Indian': '/images/cuisines/south-indian.webp',
  'North Indian': '/images/cuisines/north-indian.webp',
  Chinese: '/images/cuisines/chinese.webp',
  Biryani: '/images/cuisines/biryani.webp',
  'Street Food': '/images/cuisines/street-food.webp',
  Healthy: '/images/cuisines/healthy.webp',
  Desserts: '/images/cuisines/desserts.webp',
  Seafood: '/images/cuisines/seafood.webp',
}

export const CUISINE_NOTE: Record<Cuisine, string> = {
  'South Indian': 'Dosa, idli & filter coffee',
  'North Indian': 'Dals, paneer & hot rotis',
  Chinese: 'Indo-Chinese wok classics',
  Biryani: 'Dum-cooked rice & raita',
  'Street Food': 'Chaat, pav & kathi rolls',
  Healthy: 'Grains, greens & bowls',
  Desserts: 'Mithai & sweet endings',
  Seafood: 'Coastal curries & fries',
}

const restaurantById = new Map(restaurants.map((restaurant) => [restaurant.id, restaurant]))
const menuByRestaurant = new Map<string, Dish[]>()

for (const dish of dishes) {
  const menu = menuByRestaurant.get(dish.restaurant_id)
  if (menu) menu.push(dish)
  else menuByRestaurant.set(dish.restaurant_id, [dish])
}

export function getRestaurant(id: string): Restaurant | undefined {
  return restaurantById.get(id)
}

export function getMenu(restaurantId: string): Dish[] {
  return menuByRestaurant.get(restaurantId) ?? []
}

/** "Paneer Biryani (Large)" -> "Paneer Biryani" */
export function baseDishName(name: string): string {
  return name.replace(/\s*\((Regular|Large|Special|Combo)\)\s*$/, '').trim()
}

export function isOpenNow(restaurant: Restaurant, minutes: number = istMinutesNow()): boolean {
  return restaurant.is_open && withinHours(restaurant.open_hours, minutes)
}

function etaRange(restaurant: Restaurant, menu: Dish[]): { min: number; max: number } {
  if (!menu.length) return { min: 25, max: 40 }
  let fastest = Number.POSITIVE_INFINITY
  let slowest = 0
  for (const dish of menu) {
    fastest = Math.min(fastest, dish.prep_minutes)
    slowest = Math.max(slowest, dish.prep_minutes)
  }
  return { min: etaFor(fastest, restaurant, restaurant.city), max: etaFor(slowest, restaurant, restaurant.city) }
}

/**
 * Builds the public restaurant shape. Dataset `description` fields are untrusted text (some carry
 * injected "instructions"), so they are deliberately not projected into anything the UI renders.
 */
export function restaurantView(restaurant: Restaurant, minutes: number = istMinutesNow()): RestaurantView {
  const menu = getMenu(restaurant.id)
  const eta = etaRange(restaurant, menu)
  const cuisine = restaurant.cuisine as Cuisine
  return {
    id: restaurant.id,
    name: restaurant.name,
    city: restaurant.city as City,
    cuisine,
    rating: restaurant.rating,
    priceBand: restaurant.price_band,
    openHours: formatHours(restaurant.open_hours),
    openNow: isOpenNow(restaurant, minutes),
    etaMin: eta.min,
    etaMax: eta.max,
    image: CUISINE_IMAGE[cuisine] ?? CUISINE_IMAGE['North Indian'],
    hasVeg: menu.some((dish) => dish.veg_type === 'veg'),
    hasJain: menu.some((dish) => dish.veg_type === 'veg' && dish.jain_friendly),
    dishCount: menu.length,
  }
}

export function dishView(dish: Dish, restaurant: Restaurant, minutes: number = istMinutesNow()): DishView {
  return {
    id: dish.id,
    name: dish.name,
    price: dish.price,
    rating: dish.rating,
    spiceLevel: dish.spice_level,
    vegType: dish.veg_type,
    jainFriendly: dish.jain_friendly,
    allergens: dish.allergens,
    prepMinutes: dish.prep_minutes,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    restaurantCuisine: restaurant.cuisine as Cuisine,
    city: restaurant.city as City,
    etaMinutes: etaFor(dish.prep_minutes, restaurant, restaurant.city),
    restaurantOpenNow: isOpenNow(restaurant, minutes),
  }
}

export function menuViews(restaurant: Restaurant, minutes: number = istMinutesNow()): DishView[] {
  return getMenu(restaurant.id).map((dish) => dishView(dish, restaurant, minutes))
}

export function countRestaurantsByCuisine(): Record<Cuisine, number> {
  const counts = Object.fromEntries(CUISINES.map((cuisine) => [cuisine, 0])) as Record<Cuisine, number>
  for (const restaurant of restaurants) {
    const cuisine = restaurant.cuisine as Cuisine
    if (cuisine in counts) counts[cuisine] += 1
  }
  return counts
}

/** Highest-rated open kitchens with one pick per cuisine, then filled out by rating. */
export function featuredRestaurants(minutes: number, limit = 6): RestaurantView[] {
  const open = restaurants
    .filter((restaurant) => isOpenNow(restaurant, minutes))
    .map((restaurant) => restaurantView(restaurant, minutes))
    .sort((a, b) => b.rating - a.rating || a.etaMin - b.etaMin)

  const picks: RestaurantView[] = []
  const seenCuisines = new Set<string>()
  for (const restaurant of open) {
    if (seenCuisines.has(restaurant.cuisine)) continue
    seenCuisines.add(restaurant.cuisine)
    picks.push(restaurant)
    if (picks.length >= limit) break
  }
  for (const restaurant of open) {
    if (picks.length >= limit) break
    if (!picks.some((pick) => pick.id === restaurant.id)) picks.push(restaurant)
  }
  return picks
}

export function featuredDishes(minutes: number, limit = 4): DishView[] {
  const ranked = dishes
    .filter((dish) => {
      const restaurant = restaurantById.get(dish.restaurant_id)
      return restaurant ? isOpenNow(restaurant, minutes) && dish.rating >= 4.7 : false
    })
    .sort((a, b) => {
      const ratingA = restaurantById.get(a.restaurant_id)?.rating ?? 0
      const ratingB = restaurantById.get(b.restaurant_id)?.rating ?? 0
      return b.rating - a.rating || ratingB - ratingA
    })

  const picks: DishView[] = []
  const seenNames = new Set<string>()
  for (const dish of ranked) {
    const base = baseDishName(dish.name)
    if (seenNames.has(base)) continue
    seenNames.add(base)
    const restaurant = restaurantById.get(dish.restaurant_id)
    if (restaurant) picks.push(dishView(dish, restaurant, minutes))
    if (picks.length >= limit) break
  }
  return picks
}
