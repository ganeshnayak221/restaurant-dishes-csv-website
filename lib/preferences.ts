import { ALLERGENS, CITIES, DIETS, type City, type Diet, type Preferences } from './types'

export const DEFAULT_PREFERENCES: Preferences = {
  city: 'Bengaluru',
  diet: 'nonveg',
  allergens: [],
}

/** Accepts unknown input (request bodies, URL params) and returns safe preferences. */
export function sanitizePreferences(input: unknown): Preferences {
  const value = (input ?? {}) as Record<string, unknown>
  const city = CITIES.includes(value.city as City) ? (value.city as City) : DEFAULT_PREFERENCES.city
  const diet = DIETS.includes(value.diet as Diet) ? (value.diet as Diet) : DEFAULT_PREFERENCES.diet
  const requested = Array.isArray(value.allergens) ? value.allergens : []
  const allergens = ALLERGENS.filter((allergen) => requested.includes(allergen))
  return { city, diet, allergens }
}

export function preferencesToParams(preferences: Preferences): URLSearchParams {
  const params = new URLSearchParams()
  params.set('city', preferences.city)
  params.set('diet', preferences.diet)
  if (preferences.allergens.length) params.set('avoid', preferences.allergens.join(','))
  return params
}

export function preferencesFromParams(params: Record<string, string | string[] | undefined>): Preferences {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)
  const avoid = (first(params.avoid) ?? '').split(',').filter(Boolean)
  return sanitizePreferences({ city: first(params.city), diet: first(params.diet), allergens: avoid })
}
