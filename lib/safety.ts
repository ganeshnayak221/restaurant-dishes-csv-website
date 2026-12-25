import { ALLERGEN_LABEL } from './labels'
import type { Allergen, Diet, Dish, Preferences, VegType } from './types'

/** The only dish attributes the guardrails care about. DishView satisfies this shape as-is. */
export interface FoodFacts {
  vegType: VegType
  jainFriendly: boolean
  allergens: string[]
}

export function dishFacts(dish: Dish): FoodFacts {
  return { vegType: dish.veg_type, jainFriendly: dish.jain_friendly, allergens: dish.allergens }
}

const DIET_RANK: Record<Diet, number> = { nonveg: 0, eggetarian: 1, veg: 2, jain: 3 }

/** Returns whichever of two diets allows less food. */
export function stricterDiet(a: Diet, b: Diet): Diet {
  return DIET_RANK[a] >= DIET_RANK[b] ? a : b
}

export function dietReason(facts: FoodFacts, diet: Diet): string | null {
  switch (diet) {
    case 'nonveg':
      return null
    case 'eggetarian':
      return facts.vegType === 'nonveg' ? 'contains meat' : null
    case 'veg':
      if (facts.vegType === 'veg') return null
      return facts.vegType === 'egg' ? 'contains egg' : 'is non-vegetarian'
    case 'jain':
      if (facts.vegType !== 'veg') return 'is not vegetarian'
      return facts.jainFriendly ? null : 'is not Jain-friendly'
  }
}

export function allergenReason(facts: FoodFacts, allergens: Allergen[]): string | null {
  if (!allergens.length) return null
  // Missing allergen data must never be presented as safe.
  if (!Array.isArray(facts.allergens)) return 'has unknown allergen information'
  const hit = facts.allergens.find((item) => (allergens as string[]).includes(item))
  if (!hit) return null
  return `contains ${(ALLERGEN_LABEL[hit as Allergen] ?? hit).toLowerCase()}`
}

export function checkFacts(
  facts: FoodFacts,
  rules: Pick<Preferences, 'diet' | 'allergens'>,
): { safe: boolean; reasons: string[] } {
  const reasons: string[] = []
  const diet = dietReason(facts, rules.diet)
  if (diet) reasons.push(diet)
  const allergen = allergenReason(facts, rules.allergens)
  if (allergen) reasons.push(allergen)
  return { safe: reasons.length === 0, reasons }
}
