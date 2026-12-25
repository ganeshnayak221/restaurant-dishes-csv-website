'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition, type ReactNode } from 'react'
import { Search, X } from 'lucide-react'
import {
  countActiveFilters,
  EMPTY_FILTERS,
  filtersToQueryString,
  type RestaurantFilters,
  type SortKey,
} from '@/lib/filters'
import { ALLERGEN_LABEL, priceBand } from '@/lib/labels'
import { ALLERGENS, CITIES, CUISINES, type Allergen } from '@/lib/types'
import { cn } from '@/lib/utils'

function Chip({
  active,
  onClick,
  children,
  label,
}: {
  active: boolean
  onClick: () => void
  children: ReactNode
  label?: string
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={label}
      onClick={onClick}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
        active
          ? 'border-primary bg-primary/12 font-medium text-foreground'
          : 'border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}

function Rail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-14 shrink-0 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </span>
      <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto pb-0.5">{children}</div>
    </div>
  )
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

export function RestaurantFilters({ filters }: { filters: RestaurantFilters }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [query, setQuery] = useState(filters.q)

  const push = (next: RestaurantFilters) => {
    startTransition(() => {
      router.replace(`/restaurants${filtersToQueryString(next)}`, { scroll: false })
    })
  }

  const update = (patch: Partial<RestaurantFilters>) => push({ ...filters, q: query, ...patch })

  useEffect(() => {
    setQuery(filters.q)
  }, [filters.q])

  useEffect(() => {
    if (query === filters.q) return
    const timer = window.setTimeout(() => {
      push({ ...filters, q: query })
    }, 320)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const toggleAllergen = (allergen: Allergen) => {
    const avoid = filters.avoid.includes(allergen)
      ? filters.avoid.filter((item) => item !== allergen)
      : [...filters.avoid, allergen]
    update({ avoid })
  }

  const toggleBand = (band: number) => {
    const bands = filters.bands.includes(band)
      ? filters.bands.filter((item) => item !== band)
      : [...filters.bands, band].sort()
    update({ bands })
  }

  const clearAll = () => {
    setQuery('')
    push(EMPTY_FILTERS)
  }

  const activeCount = countActiveFilters(filters)

  return (
    <section
      aria-label="Filter kitchens"
      className={cn(
        'flex flex-col gap-4 rounded-3xl border border-border bg-card p-4 transition-opacity sm:p-5',
        pending && 'opacity-70',
      )}
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search kitchens by name, cuisine or city</span>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            type="search"
            placeholder="Search kitchens — “Chaat” or “Biryani”"
            className="h-11 w-full rounded-full border border-border bg-surface pl-10 pr-4 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/60"
          />
        </label>

        <div className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Sort</span>
            <select
              value={filters.sort}
              onChange={(event) => update({ sort: event.target.value as SortKey })}
              className="h-11 rounded-full border border-border bg-surface px-4 text-sm text-foreground outline-none focus:border-primary/60"
            >
              <option value="rating">Top rated</option>
              <option value="eta">Fastest ETA</option>
              <option value="price">Budget first</option>
            </select>
          </label>
          {activeCount > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-border px-4 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden />
              Clear {activeCount > 1 ? `(${activeCount})` : ''}
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Rail label="City">
          <Chip active={filters.city === ''} onClick={() => update({ city: '' })}>
            All cities
          </Chip>
          {CITIES.map((city) => (
            <Chip key={city} active={filters.city === city} onClick={() => update({ city: filters.city === city ? '' : city })}>
              {city}
            </Chip>
          ))}
        </Rail>

        <Rail label="Cuisine">
          <Chip active={filters.cuisine === ''} onClick={() => update({ cuisine: '' })}>
            All kitchens
          </Chip>
          {CUISINES.map((cuisine) => (
            <Chip
              key={cuisine}
              active={filters.cuisine === cuisine}
              onClick={() => update({ cuisine: filters.cuisine === cuisine ? '' : cuisine })}
            >
              {cuisine}
            </Chip>
          ))}
        </Rail>
      </div>

      <div className="grid gap-5 border-t border-border/70 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        <Group label="Rating">
          {[
            { value: 0, label: 'Any' },
            { value: 4, label: '4.0+' },
            { value: 4.5, label: '4.5+' },
          ].map((option) => (
            <Chip
              key={option.value}
              active={filters.rating === option.value}
              onClick={() => update({ rating: filters.rating === option.value ? 0 : option.value })}
            >
              {option.label}
            </Chip>
          ))}
        </Group>

        <Group label="Delivery ETA">
          {[
            { value: 0, label: 'Any' },
            { value: 30, label: '≤ 30 min' },
            { value: 45, label: '≤ 45 min' },
            { value: 60, label: '≤ 60 min' },
          ].map((option) => (
            <Chip
              key={option.value}
              active={filters.eta === option.value}
              onClick={() => update({ eta: filters.eta === option.value ? 0 : option.value })}
            >
              {option.label}
            </Chip>
          ))}
        </Group>

        <Group label="Price band">
          {[1, 2, 3].map((band) => (
            <Chip
              key={band}
              active={filters.bands.includes(band)}
              onClick={() => toggleBand(band)}
              label={`Price band ${band} of 3`}
            >
              {priceBand(band)}
            </Chip>
          ))}
        </Group>

        <Group label="Must have">
          <Chip active={filters.open} onClick={() => update({ open: !filters.open })}>
            Open now
          </Chip>
          <Chip active={filters.diet === 'veg'} onClick={() => update({ diet: filters.diet === 'veg' ? '' : 'veg' })}>
            Veg menu
          </Chip>
          <Chip
            active={filters.diet === 'jain'}
            onClick={() => update({ diet: filters.diet === 'jain' ? '' : 'jain' })}
          >
            Jain-friendly
          </Chip>
        </Group>
      </div>

      <div className="flex flex-col gap-2 border-t border-border/70 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Allergens to avoid
        </p>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map((allergen) => (
            <Chip key={allergen} active={filters.avoid.includes(allergen)} onClick={() => toggleAllergen(allergen)}>
              No {ALLERGEN_LABEL[allergen].toLowerCase()}
            </Chip>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          Kitchens stay in the list only if at least one dish on their menu clears every filter.
        </p>
      </div>
    </section>
  )
}
