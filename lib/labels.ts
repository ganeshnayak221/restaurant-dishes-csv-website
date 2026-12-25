import type { Allergen, Diet, VegType } from './types'

export const ALLERGEN_LABEL: Record<Allergen, string> = {
  peanut: 'Peanut',
  dairy: 'Dairy',
  shellfish: 'Shellfish',
  egg: 'Egg',
  tree_nut: 'Tree nuts',
  gluten: 'Gluten',
  soy: 'Soy',
}

export const ALLERGEN_FREE_LABEL: Record<Allergen, string> = {
  peanut: 'peanut-free',
  dairy: 'dairy-free',
  shellfish: 'shellfish-free',
  egg: 'egg-free',
  tree_nut: 'tree-nut-free',
  gluten: 'gluten-free',
  soy: 'soy-free',
}

export const DIET_LABEL: Record<Diet, string> = {
  nonveg: 'No diet filter',
  eggetarian: 'Eggetarian',
  veg: 'Vegetarian',
  jain: 'Jain',
}

export const VEG_LABEL: Record<VegType, string> = {
  veg: 'Veg',
  egg: 'Egg',
  nonveg: 'Non-veg',
}

export function inr(amount: number): string {
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(amount))}`
}

export function priceBand(band: number): string {
  return '₹'.repeat(Math.max(1, Math.min(3, Math.round(band))))
}

export function spiceWord(level: number): string {
  if (level <= 1) return 'Mild'
  if (level <= 3) return 'Medium'
  return 'Hot'
}

export function titleCase(value: string): string {
  return value.replace(/\b[a-z]/g, (c) => c.toUpperCase())
}

/** "Paneer Biryani (Large)" -> "Paneer Biryani" */
export function dishBaseName(name: string): string {
  return name.replace(/\s*\((Regular|Large|Special|Combo)\)\s*$/, '').trim()
}
