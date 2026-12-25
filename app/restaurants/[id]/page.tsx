import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Bike, Clock, MapPin, ShieldCheck, Sparkles, Star } from 'lucide-react'
import { AskGenieLink } from '@/components/ask-genie-link'
import { RestaurantMenu } from '@/components/restaurant-menu'
import { CUISINE_NOTE, getMenu, getRestaurant, menuViews, restaurantView } from '@/lib/data'
import { priceBand } from '@/lib/labels'
import { istMinutesNow } from '@/lib/time'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const restaurant = getRestaurant(id)
  if (!restaurant) return { title: 'Kitchen not found' }
  return {
    title: `${restaurant.name} — ${restaurant.cuisine}, ${restaurant.city}`,
    description: `Order ${restaurant.cuisine} from ${restaurant.name} in ${restaurant.city}. ${getMenu(restaurant.id).length} dishes with full diet, spice, prep time and allergen details.`,
  }
}

export default async function RestaurantPage({ params }: PageProps) {
  const { id } = await params
  const restaurant = getRestaurant(id)
  if (!restaurant) notFound()

  const minutes = istMinutesNow()
  const view = restaurantView(restaurant, minutes)
  const menu = getMenu(restaurant.id)
  const dishes = menuViews(restaurant, minutes)

  const vegCount = menu.filter((dish) => dish.veg_type === 'veg').length
  const jainCount = menu.filter((dish) => dish.veg_type === 'veg' && dish.jain_friendly).length
  const avgRating = menu.length ? (menu.reduce((sum, dish) => sum + dish.rating, 0) / menu.length).toFixed(1) : '—'
  const fastest = menu.length ? Math.min(...menu.map((dish) => dish.prep_minutes)) : 0

  const snapshot: [string, string][] = [
    ['Dishes', String(menu.length)],
    ['Veg options', String(vegCount)],
    ['Jain-friendly', String(jainCount)],
    ['Avg dish rating', avgRating],
    ['Fastest prep', `${fastest} min`],
    ['Hours', view.openHours],
  ]

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-8 pt-6 sm:px-6 lg:px-8">
      <Link
        href="/restaurants"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All kitchens
      </Link>

      <section className="relative mt-5 overflow-hidden rounded-[2.25rem] border border-border">
        <div className="relative min-h-[24rem]">
          <Image
            src={view.image}
            alt={`${view.cuisine} dishes`}
            fill
            priority
            sizes="(min-width: 1280px) 1216px, 100vw"
            className="object-cover"
          />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-background/20" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-6 sm:p-9">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full border border-border bg-background/70 px-3 py-1 font-medium backdrop-blur">
                Kitchen {restaurant.id}
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full bg-background/75 px-3 py-1 font-semibold backdrop-blur',
                  view.openNow ? 'text-veg' : 'text-muted-foreground',
                )}
              >
                <span aria-hidden className={cn('size-1.5 rounded-full', view.openNow ? 'bg-veg' : 'bg-muted-foreground')} />
                {view.openNow ? 'Open now' : 'Closed now'}
              </span>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <h1 className="text-balance text-4xl sm:text-5xl lg:text-6xl">{view.name}</h1>
                <p className="mt-3 max-w-xl text-pretty leading-relaxed text-muted-foreground">
                  {view.cuisine} favourites in {view.city}, cooked fresh. {CUISINE_NOTE[view.cuisine]}.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Star className="size-4 fill-amber text-amber" aria-hidden />
                  <span className="font-semibold">{view.rating.toFixed(1)}</span>
                  <span className="text-muted-foreground">kitchen rating</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4 text-primary" aria-hidden />
                  {view.city}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Bike className="size-4 text-primary" aria-hidden />
                  {view.etaMin}–{view.etaMax} min
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-4 text-primary" aria-hidden />
                  {view.openHours}
                </span>
                <span className="font-semibold" aria-label={`Price band ${view.priceBand} of 3`}>
                  {priceBand(view.priceBand)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <RestaurantMenu dishes={dishes} restaurantName={view.name} />

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-border bg-card p-5">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Kitchen snapshot
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
              {snapshot.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="mt-1 font-display text-2xl leading-none">{value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-3xl border border-primary/30 bg-primary/10 p-5">
            <span className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-5" aria-hidden />
            </span>
            <h2 className="mt-3 text-2xl">Let Genie pick</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Tell Genie what you feel like and it will shortlist dishes from this kitchen that clear your table
              rules.
            </p>
            <AskGenieLink
              prompt={`Order from ${restaurant.name}, whatever they recommend`}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Sparkles className="size-4" aria-hidden />
              Ask for a pick
            </AskGenieLink>
          </div>

          <div className="rounded-3xl border border-border bg-card p-5">
            <h2 className="flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" aria-hidden />
              How to read the menu
            </h2>
            <ul className="mt-4 flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
              <li>Green dot is vegetarian, amber dot contains egg, red triangle is non-veg.</li>
              <li>
                Every allergen we know about is listed. &ldquo;No listed allergens&rdquo; is not a guarantee —
                kitchens handle shared equipment.
              </li>
              <li>
                Dishes that clash with your table rules show up as <span className="text-brick">Blocked</span> and
                can&apos;t be added to your basket.
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
