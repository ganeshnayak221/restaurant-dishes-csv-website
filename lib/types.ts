export const CUISINES = [
  'South Indian',
  'North Indian',
  'Chinese',
  'Biryani',
  'Street Food',
  'Healthy',
  'Desserts',
  'Seafood',
] as const
export type Cuisine = (typeof CUISINES)[number]

export const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune'] as const
export type City = (typeof CITIES)[number]

export const ALLERGENS = ['peanut', 'dairy', 'shellfish', 'egg', 'tree_nut', 'gluten', 'soy'] as const
export type Allergen = (typeof ALLERGENS)[number]

export const DIETS = ['nonveg', 'eggetarian', 'veg', 'jain'] as const
export type Diet = (typeof DIETS)[number]

export type VegType = 'veg' | 'egg' | 'nonveg'

export interface Restaurant {
  id: string
  name: string
  city: string
  cuisine: string
  description: string
  lat: number
  lng: number
  rating: number
  open_hours: string
  is_open: boolean
  price_band: number
}

export interface Dish {
  id: string
  restaurant_id: string
  name: string
  veg_type: VegType
  jain_friendly: boolean
  spice_level: number
  allergens: string[]
  price: number
  prep_minutes: number
  rating: number
}

export interface Preferences {
  city: City
  diet: Diet
  allergens: Allergen[]
}

/** Serializable restaurant shape shared with client components. */
export interface RestaurantView {
  id: string
  name: string
  city: City
  cuisine: Cuisine
  rating: number
  priceBand: number
  openHours: string
  openNow: boolean
  etaMin: number
  etaMax: number
  image: string
  hasVeg: boolean
  hasJain: boolean
  dishCount: number
}

/** Serializable dish shape shared with client components. */
export interface DishView {
  id: string
  name: string
  price: number
  rating: number
  spiceLevel: number
  vegType: VegType
  jainFriendly: boolean
  allergens: string[]
  prepMinutes: number
  restaurantId: string
  restaurantName: string
  restaurantCuisine: Cuisine
  city: City
  etaMinutes: number
  restaurantOpenNow: boolean
}
