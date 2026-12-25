import { ALLERGENS, CITIES, CUISINES, type Allergen } from './types'

export type SortKey = 'rating' | 'eta' | 'price'

export interface RestaurantFilters {
  q: string
  city: string
  cuisine: string
  diet: '' | 'veg' | 'jain'
  avoid: Allergen[]
  bands: number[]
  rating: number
  eta: number
  open: boolean
  sort: SortKey
}

export const EMPTY_FILTERS: RestaurantFilters = {
  q: '',
  city: '',
  cuisine: '',
  diet: '',
  avoid: [],
  bands: [],
  rating: 0,
  eta: 0,
  open: false,
  sort: 'rating',
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

export function parseRestaurantFilters(params: Record<string, string | string[] | undefined>): RestaurantFilters {
  const cuisine = first(params.cuisine) ?? ''
  const city = first(params.city) ?? ''
  const sort = first(params.sort) ?? 'rating'
  const diet = first(params.diet) ?? ''
  const rating = Number(first(params.rating) ?? 0)
  const eta = Number(first(params.eta) ?? 0)
  const bands = (first(params.band) ?? '')
    .split(',')
    .map(Number)
    .filter((band) => band >= 1 && band <= 3)
  return {
    q: (first(params.q) ?? '').slice(0, 80),
    city: (CITIES as readonly string[]).includes(city) ? city : '',
    cuisine: (CUISINES as readonly string[]).includes(cuisine) ? cuisine : '',
    diet: diet === 'veg' || diet === 'jain' ? diet : '',
    avoid: (first(params.avoid) ?? '').split(',').filter((item): item is Allergen => (ALLERGENS as readonly string[]).includes(item)),
    bands: [...new Set(bands)].sort(),
    rating: [4, 4.5].includes(rating) ? rating : 0,
    eta: [30, 45, 60].includes(eta) ? eta : 0,
    open: first(params.open) === '1',
    sort: sort === 'eta' || sort === 'price' ? sort : 'rating',
  }
}

export function filtersToQueryString(filters: RestaurantFilters): string {
  const params = new URLSearchParams()
  if (filters.q.trim()) params.set('q', filters.q.trim())
  if (filters.city) params.set('city', filters.city)
  if (filters.cuisine) params.set('cuisine', filters.cuisine)
  if (filters.diet) params.set('diet', filters.diet)
  if (filters.avoid.length) params.set('avoid', filters.avoid.join(','))
  if (filters.bands.length) params.set('band', filters.bands.join(','))
  if (filters.rating) params.set('rating', String(filters.rating))
  if (filters.eta) params.set('eta', String(filters.eta))
  if (filters.open) params.set('open', '1')
  if (filters.sort !== 'rating') params.set('sort', filters.sort)
  const query = params.toString()
  return query ? `?${query}` : ''
}

export function countActiveFilters(filters: RestaurantFilters): number {
  return [
    filters.q.trim(),
    filters.city,
    filters.cuisine,
    filters.diet,
    filters.avoid.length,
    filters.bands.length,
    filters.rating,
    filters.eta,
    filters.open,
  ].filter(Boolean).length
}
