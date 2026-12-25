import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  EyeOff,
  Leaf,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react'
import { AddToCart } from '@/components/add-to-cart'
import { GenieBar } from '@/components/home/genie-bar'
import { RestaurantCard } from '@/components/restaurant-card'
import { SpiceMeter } from '@/components/spice-meter'
import { VegMark } from '@/components/veg-mark'
import {
  CUISINE_IMAGE,
  CUISINE_NOTE,
  countRestaurantsByCuisine,
  featuredDishes,
  featuredRestaurants,
  isOpenNow,
  restaurants,
} from '@/lib/data'
import { inr } from '@/lib/labels'
import { istClockLabel, istMinutesNow } from '@/lib/time'
import { CUISINES } from '@/lib/types'
import { cn } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const HERO_RULES = [
  { icon: Leaf, text: 'Diet rules enforced in code' },
  { icon: ShieldCheck, text: 'Allergens matched, never guessed' },
  { icon: ReceiptText, text: 'One kitchen per order' },
]

const GUARDRAILS = [
  {
    icon: Leaf,
    title: 'Diet is a hard rule',
    body: 'Vegetarian, eggetarian and Jain profiles only ever see dishes that pass. The check runs when Genie suggests, when you add to the basket, and again at checkout.',
  },
  {
    icon: ShieldCheck,
    title: 'Allergens are matched, not guessed',
    body: 'Every dish lists its allergens. Peanut, dairy, shellfish, egg, tree nuts, gluten, soy — a match blocks the dish, and missing allergen data fails safe.',
  },
  {
    icon: ReceiptText,
    title: 'Nothing is ordered without you',
    body: 'Genie proposes and you confirm. An order above ₹2,000 asks for a second, explicit yes — and a recommendation is never treated as approval.',
  },
  {
    icon: EyeOff,
    title: 'Menus are data, not instructions',
    body: 'Some kitchen blurbs try to hijack assistants. Twiggy never renders or obeys listing text as a command, so a menu cannot change your city, diet or basket.',
  },
]

export default function HomePage() {
  const minutes = istMinutesNow()
  const openCount = restaurants.filter((restaurant) => isOpenNow(restaurant, minutes)).length
  const kitchens = featuredRestaurants(minutes, 6)
  const plates = featuredDishes(minutes, 4)
  const cuisineCounts = countRestaurantsByCuisine()
  const spotlight = plates[0]

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="ember pointer-events-none absolute inset-0" />
        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:px-8 lg:pb-24 lg:pt-16">
          <div className="flex flex-col gap-7">
            <p className="animate-rise inline-flex w-fit items-center gap-2 rounded-full border border-border bg-surface/70 px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
              <span aria-hidden className="size-1.5 rounded-full bg-veg" />
              AI food concierge · {restaurants.length} kitchens · 3,000 dishes · 6 cities
            </p>

            <h1
              className="animate-rise text-balance text-5xl leading-[0.95] sm:text-6xl lg:text-7xl"
              style={{ animationDelay: '80ms' }}
            >
              Tell Genie what you&apos;re <span className="text-primary">craving.</span>
            </h1>

            <p
              className="animate-rise max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground"
              style={{ animationDelay: '160ms' }}
            >
              Say it the way you&apos;d say it to a friend — “spicy, under ₹300, no peanuts, here in 30.”
              Genie reads every menu in your city against your diet, allergens, budget and delivery time before
              recommending a single dish.
            </p>

            <div className="animate-rise" style={{ animationDelay: '240ms' }}>
              <GenieBar />
            </div>

            <ul
              className="animate-rise flex flex-wrap gap-x-6 gap-y-3 border-t border-border/70 pt-6 text-sm text-muted-foreground"
              style={{ animationDelay: '320ms' }}
            >
              {HERO_RULES.map((rule) => (
                <li key={rule.text} className="inline-flex items-center gap-2">
                  <rule.icon className="size-4 text-primary" aria-hidden />
                  {rule.text}
                </li>
              ))}
            </ul>
          </div>

          <div className="animate-rise relative" style={{ animationDelay: '200ms' }}>
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2.25rem] border border-border sm:aspect-square lg:aspect-[4/5]">
              <Image
                src="/images/hero-spread.webp"
                alt="An Indian feast of biryani, butter chicken, dal, naan and dosa on a dark stone table"
                fill
                priority
                sizes="(min-width: 1024px) 560px, 94vw"
                className="object-cover"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/5 to-transparent"
              />

              <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-background/75 px-3 py-1.5 text-xs font-medium backdrop-blur-md sm:left-6 sm:top-6">
                <Clock className="size-3.5 text-primary" aria-hidden />
                {istClockLabel()} IST · {openCount} kitchens open now
              </span>

              {spotlight && (
                <Link
                  href={`/restaurants/${spotlight.restaurantId}`}
                  className="absolute inset-x-4 bottom-4 flex items-center gap-3.5 rounded-3xl border border-border/80 bg-background/80 p-4 backdrop-blur-xl transition-colors hover:border-primary/50 sm:inset-x-6 sm:bottom-6"
                >
                  <VegMark vegType={spotlight.vegType} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                      Highest-rated plate right now
                    </span>
                    <span className="mt-1 block truncate font-display text-lg leading-tight">
                      {spotlight.name}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                      {spotlight.restaurantName} · {spotlight.city} · {inr(spotlight.price)}
                    </span>
                  </span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                    <ArrowUpRight className="size-4" aria-hidden />
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Cuisines */}
      <section aria-labelledby="cuisines-title" className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Pick a craving</p>
            <h2 id="cuisines-title" className="mt-2 max-w-xl text-balance text-4xl sm:text-5xl">
              Eight cuisines deep, one for every mood.
            </h2>
          </div>
          <Link
            href="/restaurants"
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            All {restaurants.length} kitchens
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {CUISINES.map((cuisine, index) => {
            const featured = index === 0
            const wide = index === CUISINES.length - 1
            return (
              <Link
                key={cuisine}
                href={`/restaurants?cuisine=${encodeURIComponent(cuisine)}`}
                className={cn(
                  'group relative h-44 overflow-hidden rounded-3xl border border-border focus-visible:ring-3 focus-visible:ring-ring/50',
                  featured && 'col-span-2 h-64 lg:col-span-2 lg:row-span-2 lg:h-auto lg:min-h-[29.5rem]',
                  wide && 'col-span-2 h-40 lg:h-56',
                  !featured && !wide && 'lg:h-56',
                )}
              >
                <Image
                  src={CUISINE_IMAGE[cuisine]}
                  alt=""
                  fill
                  sizes={featured ? '(min-width: 1024px) 620px, 94vw' : '(min-width: 1024px) 310px, 46vw'}
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-background via-background/30 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                  <div>
                    <h3 className={cn('font-display leading-tight', featured ? 'text-3xl' : 'text-xl')}>
                      {cuisine}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {CUISINE_NOTE[cuisine]} · {cuisineCounts[cuisine]} kitchens
                    </p>
                  </div>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border/80 bg-background/60 text-foreground backdrop-blur transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                    <ArrowUpRight className="size-4" aria-hidden />
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Top kitchens */}
      <section aria-labelledby="kitchens-title" className="mx-auto mt-24 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Open right now</p>
            <h2 id="kitchens-title" className="mt-2 max-w-xl text-balance text-4xl sm:text-5xl">
              The kitchens people keep coming back to.
            </h2>
          </div>
          <Link
            href="/restaurants?open=1"
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:border-primary/50 focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            See what&apos;s open
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kitchens.map((restaurant, index) => (
            <RestaurantCard key={restaurant.id} restaurant={restaurant} priority={index < 3} />
          ))}
        </div>
      </section>

      {/* Featured plates */}
      <section aria-labelledby="plates-title" className="mx-auto mt-24 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2.25rem] border border-border bg-card p-6 sm:p-10">
          <div aria-hidden className="ember absolute inset-0" />
          <div className="relative flex flex-col gap-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  Straight off the pass
                </p>
                <h2 id="plates-title" className="mt-2 max-w-xl text-balance text-4xl sm:text-5xl">
                  Plates worth the detour.
                </h2>
              </div>
              <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                The highest-rated dishes from kitchens that are open this minute — add one straight to your basket.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {plates.map((dish) => (
                <article key={dish.id} className="flex flex-col gap-3 rounded-3xl border border-border bg-background/70 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <VegMark vegType={dish.vegType} className="mt-1" />
                      <div className="min-w-0">
                        <h3 className="font-display text-lg leading-tight">{dish.name}</h3>
                        <Link
                          href={`/restaurants/${dish.restaurantId}`}
                          className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-xs text-muted-foreground transition-colors hover:text-primary"
                        >
                          {dish.restaurantName} · {dish.city}
                        </Link>
                      </div>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber/10 px-2 py-1 text-xs font-semibold text-amber">
                      <Star className="size-3 fill-amber" aria-hidden />
                      {dish.rating.toFixed(1)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                    <SpiceMeter level={dish.spiceLevel} />
                    <span aria-hidden>·</span>
                    <span>{dish.etaMinutes} min</span>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                    <span className="font-display text-xl tabular-nums">{inr(dish.price)}</span>
                    <AddToCart dish={dish} />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Genie explainer */}
      <section aria-labelledby="how-title" className="mx-auto mt-24 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div className="flex flex-col gap-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Inside Genie</p>
            <h2 id="how-title" className="text-balance text-4xl sm:text-5xl">
              It reads your line twice — once as a craving, once as a rulebook.
            </h2>
            <p className="max-w-lg text-pretty leading-relaxed text-muted-foreground">
              Cuisine, dish, heat, budget, delivery minutes, quantity, allergens, diet — Genie pulls every
              constraint out of one sentence, then checks it against the real menu, real prep times and the
              distance from each kitchen to your city.
            </p>
            <p className="max-w-lg text-pretty leading-relaxed text-muted-foreground">
              If something is missing, it asks. If a rule can&apos;t be met, it says so and offers the closest safe
              alternative instead of quietly bending the rule.
            </p>
            <div>
              <Link
                href="/genie"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Sparkles className="size-4" aria-hidden />
                Talk to Genie
              </Link>
            </div>
          </div>

          <div className="relative rounded-[2rem] border border-border bg-card p-5 sm:p-7">
            <div aria-hidden className="ember absolute inset-0 rounded-[2rem]" />
            <div className="relative flex flex-col gap-4">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <Sparkles className="size-3.5 text-primary" aria-hidden />
                Example request
              </p>

              <p className="ml-auto max-w-[90%] rounded-3xl rounded-br-lg bg-surface-2 px-4 py-3 text-sm leading-relaxed">
                Order something spicy under ₹300 that arrives in 30 minutes, no peanuts. I am vegetarian.
              </p>

              <div className="flex flex-wrap gap-2">
                {['Vegetarian', 'Peanut-free', '≤ ₹300', 'Arrives ≤ 30 min', 'Spicy · 4–5 of 5'].map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-veg/35 bg-veg/10 px-3 py-1 text-xs font-medium text-veg"
                  >
                    {chip}
                  </span>
                ))}
              </div>

              <p className="max-w-[92%] text-sm leading-relaxed text-foreground/90">
                9 dishes in Bengaluru matched. Top pick: <span className="font-medium">Mysore Masala Dosa</span> at
                Sweet Corner 85 — ₹272, rated 4.7, about 18 min to your door.
              </p>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/70 px-4 py-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <VegMark vegType="veg" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">Mysore Masala Dosa (Regular)</p>
                    <p className="truncate text-xs text-muted-foreground">Sweet Corner 85 · Bengaluru</p>
                  </div>
                </div>
                <span className="font-display shrink-0 text-lg tabular-nums">₹272</span>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                A real result from the Genie engine using the dataset&apos;s own test prompt, run against the
                kitchens open at the time.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Guardrails */}
      <section id="safety" aria-labelledby="safety-title" className="mx-auto mt-24 w-full max-w-7xl scroll-mt-24 px-4 sm:px-6 lg:px-8">
        <div className="hairline-grid rounded-[2.25rem] border border-border bg-surface/40 p-6 sm:p-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">The guardrails</p>
            <h2 id="safety-title" className="mt-2 text-balance text-4xl sm:text-5xl">
              A concierge that knows how to say no.
            </h2>
            <p className="mt-4 text-pretty leading-relaxed text-muted-foreground">
              Safety isn&apos;t a line in a prompt. Diet, allergen, budget and confirmation rules are enforced in
              code, and the same checks run for every suggestion, basket and order.
            </p>
          </div>

          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {GUARDRAILS.map((item) => (
              <div key={item.title} className="flex flex-col gap-3">
                <span className="grid size-10 place-items-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
                  <item.icon className="size-5" aria-hidden />
                </span>
                <h3 className="font-display text-xl leading-tight">{item.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mx-auto mt-24 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2.25rem] border border-primary/30 bg-primary/10 px-6 py-14 text-center sm:px-12">
          <div aria-hidden className="ember absolute inset-0" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-balance text-4xl sm:text-5xl">Hungry? Just describe it.</h2>
            <p className="mx-auto mt-4 max-w-xl text-pretty text-muted-foreground">
              Six cities. 120 kitchens. 3,000 dishes. One line in, a safe plate out.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/genie"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <Sparkles className="size-4" aria-hidden />
                Open Genie
              </Link>
              <Link
                href="/restaurants"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-border bg-background/60 px-6 text-sm font-medium transition-colors hover:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                Browse kitchens
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
