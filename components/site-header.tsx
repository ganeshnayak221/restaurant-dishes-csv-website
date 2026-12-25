'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { MapPin, ShoppingBag, Sparkles } from 'lucide-react'
import { useStore } from '@/components/store-provider'
import { ALLERGEN_LABEL, DIET_LABEL } from '@/lib/labels'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/restaurants', label: 'Kitchens' },
  { href: '/genie', label: 'Genie' },
  { href: '/#safety', label: 'Safety' },
]

export function SiteHeader() {
  const pathname = usePathname()
  const { preferences, openPrefs, openCart, itemCount } = useStore()

  const summaryBits: string[] = []
  if (preferences.diet !== 'nonveg') {
    summaryBits.push(preferences.diet === 'veg' ? 'Veg' : DIET_LABEL[preferences.diet])
  }
  if (preferences.allergens.length) summaryBits.push(`${preferences.allergens.length} avoid`)

  const rulesLabel =
    preferences.diet === 'nonveg' && !preferences.allergens.length
      ? 'no diet or allergen filters'
      : [
          preferences.diet !== 'nonveg' ? DIET_LABEL[preferences.diet] : null,
          preferences.allergens.length
            ? `avoiding ${preferences.allergens.map((allergen) => ALLERGEN_LABEL[allergen]).join(', ')}`
            : null,
        ]
          .filter(Boolean)
          .join(', ')

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="Twiggy Genie — home">
            <span className="grid size-9 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-[0_10px_30px_-10px_rgba(255,106,43,0.9)]">
              <Sparkles className="size-[18px]" aria-hidden />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">
              twiggy<span className="text-primary">genie</span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => {
              const active = item.href.startsWith('/#') ? false : pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
                    active ? 'bg-surface-2 text-foreground' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openPrefs}
            aria-label={`Delivery city ${preferences.city}, ${rulesLabel}. Edit table rules`}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm transition-colors hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <MapPin className="size-4 text-primary" aria-hidden />
            <span className="max-w-24 truncate font-medium sm:max-w-none">{preferences.city}</span>
            {summaryBits.length > 0 && (
              <span className="hidden text-muted-foreground sm:inline">· {summaryBits.join(' · ')}</span>
            )}
          </button>

          <button
            type="button"
            onClick={openCart}
            aria-label={`Open cart, ${itemCount} item${itemCount === 1 ? '' : 's'}`}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <ShoppingBag className="size-4" aria-hidden />
            <span className="hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="grid min-w-5 place-items-center rounded-full bg-primary-foreground px-1.5 text-xs font-bold text-primary tabular-nums">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
