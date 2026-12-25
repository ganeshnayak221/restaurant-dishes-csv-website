import type { Metadata } from 'next'
import Link from 'next/link'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { RestaurantCard } from '@/components/restaurant-card'
import { RestaurantFilters } from '@/components/restaurant-filters'
import { getMenu, restaurantView, restaurants } from '@/lib/data'
import { countActiveFilters, parseRestaurantFilters } from '@/lib/filters'
import { checkFacts, dishFacts } from '@/lib/safety'
import { istMinutesNow } from '@/lib/time'
import type { Diet } from '@/lib/types'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Kitchens',
  description:
    'Search 120 Twiggy kitchens across six Indian cities by cuisine, city, budget, rating, delivery time, diet and allergens.',
}

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function RestaurantsPage({ searchParams }: PageProps) {
  const filters = parseRestaurantFilters(await searchParams)
  const minutes = istMinutesNow()
  const needle = filters.q.trim().toLowerCase()

  const views = new Map(restaurants.map((restaurant) => [restaurant.id, restaurantView(restaurant, minutes)]))
  const diet: Diet = filters.diet === 'jain' ? 'jain' : filters.diet === 'veg' ? 'veg' : 'nonveg'
  const hasDishRule = diet !== 'nonveg' || filters.avoid.length > 0

  const matched = restaurants
    .filter((restaurant) => {
      const view = views.get(restaurant.id)!
      if (filters.city && restaurant.city !== filters.city) return false
      if (filters.cuisine && restaurant.cuisine !== filters.cuisine) return false
      if (filters.bands.length && !filters.bands.includes(restaurant.price_band)) return false
      if (filters.rating && view.rating < filters.rating) return false
      if (filters.open && !view.openNow) return false
      if (filters.eta && view.etaMin > filters.eta) return false
      if (needle && !`${restaurant.name} ${restaurant.cuisine} ${restaurant.city}`.toLowerCase().includes(needle)) {
        return false
      }
      if (hasDishRule) {
        const hasSafeDish = getMenu(restaurant.id).some((dish) =>
          checkFacts(dishFacts(dish), { diet, allergens: filters.avoid }).safe,
        )
        if (!hasSafeDish) return false
      }
      return true
    })
    .map((restaurant) => views.get(restaurant.id)!)

  const sorted = [...matched].sort((a, b) => {
    if (filters.sort === 'eta') return a.etaMin - b.etaMin || b.rating - a.rating
    if (filters.sort === 'price') return a.priceBand - b.priceBand || b.rating - a.rating
    return b.rating - a.rating || a.etaMin - b.etaMin
  })

  const activeCount = countActiveFilters(filters)

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Kitchens</p>
        <h1 className="mt-2 text-balance text-4xl sm:text-5xl lg:text-6xl">Find your kitchen.</h1>
        <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
          Filter {restaurants.length} kitchens across six cities by cuisine, budget, delivery time, diet and
          allergens. Every rule is checked against real menus and dish-level allergen data — a kitchen stays in
          the list only if it has at least one dish that clears them all.
        </p>
      </header>

      <div className="mt-8">
        <RestaurantFilters filters={filters} />
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" role="status">
          <span className="font-semibold text-foreground">{sorted.length}</span> of {restaurants.length} kitchens
          {activeCount > 0 ? ` · ${activeCount} filter${activeCount === 1 ? '' : 's'} on` : ''}
        </p>
        <p className="text-xs text-muted-foreground">
          {filters.open ? 'Open status checked in IST right now' : 'Hours shown in IST'}
        </p>
      </div>

      {sorted.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border px-6 py-20 text-center">
          <span className="grid size-14 place-items-center rounded-full border border-border bg-surface text-muted-foreground">
            <SlidersHorizontal className="size-6" aria-hidden />
          </span>
          <div>
            <p className="font-display text-2xl">No kitchen clears all of those filters</p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Loosen one rule — a lower rating floor, a longer delivery window, or one less allergen — and the
              shortlist opens up.
            </p>
          </div>
          <Link
            href="/restaurants"
            className="mt-1 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <RotateCcw className="size-4" aria-hidden />
            Reset filters
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sorted.map((view, index) => (
            <li key={view.id}>
              <RestaurantCard restaurant={view} priority={index < 3} />
            </li>
          ))}
        </ul>
      )}

      <p className="mt-10 max-w-3xl text-xs leading-relaxed text-muted-foreground">
        Delivery ETA is dish prep time plus travel from the kitchen to the city centre at an average of 22 km/h.
        A kitchen&apos;s range runs from its fastest dish to its slowest. Menus list every known allergen; “no
        listed allergens” is not a guarantee, since kitchens share equipment.
      </p>
    </div>
  )
}
