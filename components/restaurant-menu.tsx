'use client'

import { useMemo, useState } from 'react'
import { RotateCcw, Search, ShieldAlert, Star } from 'lucide-react'
import { AddToCart } from '@/components/add-to-cart'
import { SpiceMeter } from '@/components/spice-meter'
import { VegMark } from '@/components/veg-mark'
import { useStore } from '@/components/store-provider'
import { ALLERGEN_LABEL, VEG_LABEL, inr } from '@/lib/labels'
import { checkFacts } from '@/lib/safety'
import type { Allergen, DishView } from '@/lib/types'
import { cn } from '@/lib/utils'

type Filter = 'all' | 'safe' | 'veg' | 'jain'
type Sort = 'rating' | 'price' | 'spice'

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All dishes' },
  { value: 'safe', label: 'Safe for me' },
  { value: 'veg', label: 'Veg only' },
  { value: 'jain', label: 'Jain-friendly' },
]

export function RestaurantMenu({ dishes, restaurantName }: { dishes: DishView[]; restaurantName: string }) {
  const { preferences } = useStore()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('rating')

  const hasRules = preferences.diet !== 'nonveg' || preferences.allergens.length > 0

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return dishes
      .filter((dish) => {
        if (needle && !dish.name.toLowerCase().includes(needle)) return false
        if (filter === 'safe' && !checkFacts(dish, preferences).safe) return false
        if (filter === 'veg' && dish.vegType !== 'veg') return false
        if (filter === 'jain' && !(dish.jainFriendly && dish.vegType === 'veg')) return false
        return true
      })
      .sort((a, b) => {
        if (sort === 'price') return a.price - b.price
        if (sort === 'spice') return b.spiceLevel - a.spiceLevel || b.rating - a.rating
        return b.rating - a.rating
      })
  }, [dishes, query, filter, sort, preferences])

  return (
    <section aria-labelledby="menu-title" className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Menu</p>
            <h2 id="menu-title" className="mt-1 text-3xl">
              What {restaurantName} is cooking
            </h2>
          </div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Showing {visible.length} of {dishes.length} dishes
          </p>
        </div>

        <div className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex-1">
              <span className="sr-only">Search this menu</span>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                type="search"
                placeholder="Search dishes — dosa, paneer, kheer…"
                className="h-11 w-full rounded-full border border-border bg-surface pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/60"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="shrink-0">Sort</span>
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value as Sort)}
                className="h-11 rounded-full border border-border bg-surface px-4 text-sm text-foreground outline-none focus:border-primary/60"
              >
                <option value="rating">Top rated</option>
                <option value="price">Lowest price</option>
                <option value="spice">Spiciest first</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
                className={cn(
                  'inline-flex h-9 items-center rounded-full border px-4 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
                  filter === item.value
                    ? 'border-primary bg-primary/12 text-foreground'
                    : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
              </button>
            ))}
            {filter === 'safe' && !hasRules && (
              <span className="inline-flex h-9 items-center rounded-full border border-dashed border-border px-4 text-xs text-muted-foreground">
                No table rules yet — everything passes
              </span>
            )}
          </div>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border px-6 py-14 text-center">
          <p className="font-display text-2xl">No dishes match those filters</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Try a different word, or clear the filters to see the full menu.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setFilter('all')
              setSort('rating')
            }}
            className="mt-2 inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-medium transition-colors hover:border-primary/50"
          >
            <RotateCcw className="size-4" aria-hidden />
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="flex flex-col">
          {visible.map((dish) => {
            const safety = checkFacts(dish, preferences)
            const allergens = Array.isArray(dish.allergens) ? dish.allergens : []
            return (
              <li
                key={dish.id}
                className="flex flex-col gap-4 border-b border-border/70 py-5 first:pt-0 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <VegMark vegType={dish.vegType} />
                    <h3 className="font-display text-lg leading-snug">{dish.name}</h3>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber">
                      <Star className="size-3.5 fill-amber" aria-hidden />
                      {dish.rating.toFixed(1)}
                      <span className="sr-only">out of 5</span>
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted-foreground">
                    <SpiceMeter level={dish.spiceLevel} />
                    <span aria-hidden>·</span>
                    <span>{dish.prepMinutes} min prep</span>
                    <span aria-hidden>·</span>
                    <span>{VEG_LABEL[dish.vegType]}</span>
                    {dish.jainFriendly && dish.vegType === 'veg' && (
                      <span className="rounded-full border border-veg/40 px-2 py-0.5 text-[11px] font-medium text-veg">
                        Jain-friendly
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {allergens.length === 0 ? (
                      <span className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground">
                        No listed allergens
                      </span>
                    ) : (
                      <>
                        <span className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">Contains</span>
                        {allergens.map((allergen) => (
                          <span
                            key={allergen}
                            className="rounded-full border border-amber/35 bg-amber/10 px-2.5 py-1 text-[11px] font-medium text-amber"
                          >
                            {ALLERGEN_LABEL[allergen as Allergen] ?? allergen}
                          </span>
                        ))}
                      </>
                    )}
                    {!safety.safe && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-brick/40 bg-brick/10 px-2.5 py-1 text-[11px] font-medium text-brick">
                        <ShieldAlert className="size-3" aria-hidden />
                        Conflicts with your rules: {safety.reasons.join(', ')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-start">
                  <span className="font-display text-xl tabular-nums">{inr(dish.price)}</span>
                  <AddToCart dish={dish} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
