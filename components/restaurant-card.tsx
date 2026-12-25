import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Bike, Leaf, MapPin, Star } from 'lucide-react'
import { priceBand } from '@/lib/labels'
import type { RestaurantView } from '@/lib/types'
import { cn } from '@/lib/utils'

export function RestaurantCard({
  restaurant,
  priority = false,
  className,
}: {
  restaurant: RestaurantView
  priority?: boolean
  className?: string
}) {
  return (
    <Link
      href={`/restaurants/${restaurant.id}`}
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
    >
      <div className="relative aspect-[5/3] overflow-hidden">
        <Image
          src={restaurant.image}
          alt={`${restaurant.cuisine} dishes`}
          fill
          priority={priority}
          sizes="(min-width: 1280px) 400px, (min-width: 768px) 45vw, 92vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-card via-card/10 to-transparent" />
        <span
          className={cn(
            'absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-background/80 px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md',
            restaurant.openNow ? 'text-veg' : 'text-muted-foreground',
          )}
        >
          <span aria-hidden className={cn('size-1.5 rounded-full', restaurant.openNow ? 'bg-veg' : 'bg-muted-foreground')} />
          {restaurant.openNow ? 'Open now' : `Opens ${restaurant.openHours.split(' – ')[0]}`}
        </span>
        <span className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full bg-background/80 px-2.5 py-1 text-xs font-semibold backdrop-blur-md">
          <Star className="size-3.5 fill-amber text-amber" aria-hidden />
          {restaurant.rating.toFixed(1)}
          <span className="sr-only">out of 5</span>
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-5 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-xl leading-tight">{restaurant.name}</h3>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground">
              <span>{restaurant.cuisine}</span>
              <span aria-hidden>·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3.5" aria-hidden />
                {restaurant.city}
              </span>
            </p>
          </div>
          <ArrowUpRight
            className="mt-1 size-5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
            aria-hidden
          />
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Bike className="size-3.5 text-primary" aria-hidden />
            {restaurant.etaMin}–{restaurant.etaMax} min
          </span>
          <span aria-label={`Price band ${restaurant.priceBand} of 3`} className="font-semibold tracking-tight text-foreground/80">
            {priceBand(restaurant.priceBand)}
          </span>
          {restaurant.hasVeg && (
            <span className="inline-flex items-center gap-1 text-veg">
              <Leaf className="size-3.5" aria-hidden />
              Veg menu
            </span>
          )}
          {restaurant.hasJain && (
            <span className="rounded-full border border-border px-2 py-0.5 text-[11px]">Jain-friendly</span>
          )}
        </div>
      </div>
    </Link>
  )
}
