'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { ArrowRight, ArrowUpRight, Bike, Clock, Send, Settings2, ShieldAlert, Sparkles, Star } from 'lucide-react'
import { AddToCart } from '@/components/add-to-cart'
import { SpiceMeter } from '@/components/spice-meter'
import { VegMark } from '@/components/veg-mark'
import { useStore } from '@/components/store-provider'
import type { ChipTone, GeniePick, GenieResponse } from '@/lib/genie'
import { ALLERGEN_LABEL, DIET_LABEL, dishBaseName, inr, spiceWord } from '@/lib/labels'
import type { Allergen, Preferences } from '@/lib/types'
import { cn } from '@/lib/utils'

interface Starter {
  label: string
  prompt: string
}

interface Turn {
  id: string
  query: string
  response: GenieResponse
}

interface GenieExperienceProps {
  starters: Starter[]
  initialQuery?: string
  initialResponse?: GenieResponse | null
  syncPreferences?: Preferences | null
}

function toneClass(tone: ChipTone): string {
  if (tone === 'diet' || tone === 'allergen') return 'border-veg/35 bg-veg/10'
  if (tone === 'budget' || tone === 'eta' || tone === 'spice') return 'border-amber/35 bg-amber/10'
  if (tone === 'cuisine' || tone === 'dish') return 'border-primary/35 bg-primary/10'
  return 'border-border bg-surface/60'
}

function Welcome({ starters, onPick, disabled }: { starters: Starter[]; onPick: (message: string) => void; disabled: boolean }) {
  return (
    <div className="flex flex-col items-center gap-6 py-6 text-center sm:py-10">
      <span className="grid size-14 place-items-center rounded-3xl bg-primary/12 text-primary">
        <Sparkles className="size-6" aria-hidden />
      </span>
      <div className="max-w-md">
        <p className="font-display text-2xl sm:text-3xl">What are you hungry for?</p>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Just talk to Genie like you would text a friend. Ask for a dish, a budget, a kitchen — or simply what&apos;s
          good tonight.
        </p>
      </div>
      <ul className="grid w-full max-w-xl gap-2 sm:grid-cols-2">
        {starters.map((starter) => (
          <li key={starter.prompt}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(starter.prompt)}
              className="group flex h-full w-full items-center justify-between gap-3 rounded-2xl border border-border bg-surface/60 px-4 py-3 text-left text-sm transition-colors hover:border-primary/50 disabled:opacity-50"
            >
              <span>{starter.label}</span>
              <ArrowRight
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden
              />
              <span className="sr-only">— send “{starter.prompt}”</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Typing() {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
        <Sparkles className="size-4" aria-hidden />
      </span>
      <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <span aria-hidden className="flex items-center gap-1">
          {[0, 1, 2].map((dot) => (
            <span
              key={dot}
              className="typing-dot size-1.5 rounded-full bg-primary"
              style={{ animationDelay: `${dot * 160}ms` }}
            />
          ))}
        </span>
        Reading menus against your rules…
      </span>
    </div>
  )
}

function PickCard({ pick, label }: { pick: GeniePick; label: string }) {
  const { restaurant, dishes } = pick
  return (
    <div className="max-w-[62ch] overflow-hidden rounded-3xl border border-border bg-surface/60">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 p-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">{label}</p>
          <Link
            href={`/restaurants/${restaurant.id}`}
            className="mt-1 inline-flex items-center gap-1.5 font-display text-xl leading-tight transition-colors hover:text-primary"
          >
            {restaurant.name}
            <ArrowUpRight className="size-4 shrink-0" aria-hidden />
          </Link>
          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
            <span>
              {restaurant.cuisine} · {restaurant.city}
            </span>
            <span className="inline-flex items-center gap-1">
              <Star className="size-3 fill-amber text-amber" aria-hidden />
              {restaurant.rating.toFixed(1)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Bike className="size-3 text-primary" aria-hidden />
              {pick.etaMinutes} min
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3 text-primary" aria-hidden />
              {restaurant.openHours}
            </span>
          </p>
        </div>
        <span
          className={cn(
            'shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold',
            restaurant.openNow ? 'bg-veg/12 text-veg' : 'bg-surface-2 text-muted-foreground',
          )}
        >
          {restaurant.openNow ? 'Open now' : 'Closed'}
        </span>
      </div>

      <ul>
        {dishes.map((dish, index) => {
          const allergens = Array.isArray(dish.allergens) ? dish.allergens : []
          return (
            <li
              key={dish.id}
              className="flex flex-col gap-3 border-b border-border/60 p-4 last:border-b-0 sm:flex-row sm:items-start"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <VegMark vegType={dish.vegType} className="mt-1" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p className="text-sm font-medium leading-snug">{dish.name}</p>
                    {index === 0 && pick.quantity > 1 && (
                      <span className="whitespace-nowrap rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary">
                        × {pick.quantity} for this order
                      </span>
                    )}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <SpiceMeter level={dish.spiceLevel} showLabel={false} />
                      {spiceWord(dish.spiceLevel)}
                    </span>
                    <span aria-hidden>·</span>
                    <span>{dish.etaMinutes} min</span>
                    <span aria-hidden>·</span>
                    <span>
                      {allergens.length === 0
                        ? 'No listed allergens'
                        : `Contains ${allergens
                            .map((allergen) => (ALLERGEN_LABEL[allergen as Allergen] ?? allergen).toLowerCase())
                            .join(', ')}`}
                    </span>
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center justify-between gap-3 pl-7 sm:flex-col sm:items-end sm:pl-0">
                <span className="font-display text-lg tabular-nums">{inr(dish.price)}</span>
                <AddToCart dish={dish} suggestedQuantity={index === 0 ? pick.quantity : 1} />
              </div>
            </li>
          )
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 px-4 py-3 text-sm">
        <span className="text-muted-foreground">
          {dishes.length} dish{dishes.length === 1 ? '' : 'es'} from this kitchen
          {pick.quantity > 1 ? ` · ${pick.quantity} × ${dishBaseName(dishes[0].name)}` : ''}
        </span>
        <span className="font-semibold tabular-nums">{inr(pick.total)}</span>
      </div>

      {pick.largeOrder && (
        <p className="flex items-start gap-2 border-t border-amber/30 bg-amber/10 px-4 py-3 text-xs leading-relaxed text-amber">
          <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          Over ₹2,000 — this order needs an explicit confirmation of the full amount before it is placed.
        </p>
      )}
    </div>
  )
}

function GenieReply({
  response,
  onFollowUp,
  disabled,
}: {
  response: GenieResponse
  onFollowUp: (message: string) => void
  disabled: boolean
}) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
        <Sparkles className="size-4" aria-hidden />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <p className="max-w-[62ch] text-[15px] leading-relaxed text-foreground/95">{response.reply}</p>

        {response.chips.length > 0 && (
          <ul className="flex flex-wrap gap-2" aria-label="What Genie understood">
            {response.chips.map((chip) => (
              <li
                key={`${chip.label}-${chip.value}`}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs',
                  toneClass(chip.tone),
                )}
              >
                <span className="text-muted-foreground">{chip.label}</span>
                <span className="font-medium text-foreground">{chip.value}</span>
              </li>
            ))}
          </ul>
        )}

        {response.blocked && (
          <div className="max-w-[62ch] rounded-2xl border border-amber/40 bg-amber/10 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-amber">
              <ShieldAlert className="size-4 shrink-0" aria-hidden />
              {response.blocked.title}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-foreground/85">{response.blocked.detail}</p>
          </div>
        )}

        {response.clarify && (
          <div className="max-w-[62ch] rounded-2xl border border-border bg-surface/70 p-4">
            <p className="text-sm font-medium">{response.clarify.question}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {response.clarify.options.map((option) => (
                <button
                  key={option.prompt}
                  type="button"
                  disabled={disabled}
                  onClick={() => onFollowUp(option.prompt)}
                  className="rounded-full border border-border bg-background px-3.5 py-2 text-sm transition-colors hover:border-primary/60 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {response.pick && (
          <PickCard pick={response.pick} label={response.blocked ? 'Safe alternative' : 'Genie’s pick'} />
        )}

        {response.alsoConsider.length > 0 && (
          <div className="max-w-[62ch]">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Also fits</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {response.alsoConsider.map((restaurant) => (
                <li key={restaurant.id}>
                  <Link
                    href={`/restaurants/${restaurant.id}`}
                    className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-3 py-1.5 text-xs transition-colors hover:border-primary/50"
                  >
                    {restaurant.name}
                    <span className="text-muted-foreground">
                      · {restaurant.cuisine} · {restaurant.etaMin}–{restaurant.etaMax} min
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

export function GenieExperience({
  starters,
  initialQuery,
  initialResponse,
  syncPreferences,
}: GenieExperienceProps) {
  const { preferences, replacePreferences, openPrefs } = useStore()

  const [turns, setTurns] = useState<Turn[]>(() =>
    initialQuery && initialResponse ? [{ id: 'initial', query: initialQuery, response: initialResponse }] : [],
  )
  const [draft, setDraft] = useState('')
  const [pendingQuery, setPendingQuery] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const syncedPreferences = useRef(false)
  useEffect(() => {
    if (syncPreferences && !syncedPreferences.current) {
      syncedPreferences.current = true
      replacePreferences(syncPreferences)
    }
  }, [syncPreferences, replacePreferences])

  const endRef = useRef<HTMLDivElement>(null)
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [turns.length, pendingQuery])

  const send = async (message: string) => {
    const text = message.trim()
    if (!text || pendingQuery) return

    setDraft('')
    setError(null)
    setPendingQuery(text)

    const lastPick = turns[turns.length - 1]?.response.pick
    const context = lastPick
      ? {
          dishTerm: dishBaseName(lastPick.dishes[0].name).toLowerCase(),
          restaurantId: lastPick.restaurant.id,
        }
      : undefined
    const history = turns
      .flatMap((turn) => [
        { role: 'user', content: turn.query },
        { role: 'assistant', content: turn.response.reply },
      ])
      .slice(-12)

    try {
      const response = await fetch('/api/genie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, preferences, context, history }),
      })
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null
        throw new Error(payload?.error ?? 'Genie could not answer that one.')
      }
      const data = (await response.json()) as GenieResponse
      setTurns((current) => [...current, { id: `${Date.now()}-${current.length}`, query: text, response: data }])
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Genie could not reach the kitchens. Try again in a moment.')
    } finally {
      setPendingQuery(null)
    }
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void send(draft)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey) return
    // Never submit while an IME (e.g. CJK composition) is still composing.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    void send(draft)
  }

  const engine = turns[turns.length - 1]?.response.engine ?? 'ai'

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-8 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Genie</p>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/60 px-2.5 py-1 text-[11px] text-muted-foreground">
            <Sparkles className="size-3 text-primary" aria-hidden />
            {engine === 'rules' ? 'Rules engine · AI fallback' : 'AI-powered via Gemini API'}
          </span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="max-w-2xl text-balance text-4xl sm:text-5xl">
            Talk to Genie like a friend.
          </h1>
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
            Ask anything — what&apos;s open, the best-rated biryani in Pune, or dinner under ₹300. Genie reads all 120
            kitchens and 3,000 dishes live, and still follows your rules.
          </p>
        </div>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section
          aria-label="Conversation with Genie"
          aria-busy={pendingQuery !== null}
          className="flex min-h-[34rem] flex-col overflow-hidden rounded-[2rem] border border-border bg-card"
        >
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-7" aria-live="polite">
            {turns.length === 0 && !pendingQuery ? (
              <Welcome starters={starters} onPick={(message) => void send(message)} disabled={pendingQuery !== null} />
            ) : (
              <ol className="flex flex-col gap-7">
                {turns.map((turn) => (
                  <li key={turn.id} className="flex flex-col gap-4">
                    <p className="ml-auto max-w-[88%] rounded-3xl rounded-br-lg bg-surface-2 px-4 py-3 text-sm leading-relaxed sm:max-w-[70%]">
                      {turn.query}
                    </p>
                    <GenieReply response={turn.response} onFollowUp={(message) => void send(message)} disabled={pendingQuery !== null} />
                  </li>
                ))}
                {pendingQuery && (
                  <li className="flex flex-col gap-4">
                    <p className="ml-auto max-w-[88%] rounded-3xl rounded-br-lg bg-surface-2 px-4 py-3 text-sm leading-relaxed sm:max-w-[70%]">
                      {pendingQuery}
                    </p>
                    <Typing />
                  </li>
                )}
              </ol>
            )}

            {error && (
              <p role="alert" className="mt-4 rounded-2xl border border-brick/40 bg-brick/10 px-4 py-3 text-sm text-brick">
                {error}
              </p>
            )}

            <div ref={endRef} />
          </div>

          <form onSubmit={onSubmit} className="border-t border-border/80 bg-surface/60 p-3 sm:p-4">
            <div className="flex items-end gap-2 rounded-3xl border border-border bg-background p-2 pl-4 focus-within:border-primary/60">
              <label htmlFor="genie-input" className="sr-only">
                Message Genie
              </label>
              <textarea
                id="genie-input"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={onKeyDown}
                rows={1}
                maxLength={400}
                placeholder="e.g. what's open right now? or a light Jain lunch under ₹300"
                className="max-h-32 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-sm leading-relaxed outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={pendingQuery !== null || !draft.trim()}
                className="inline-flex h-11 shrink-0 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span className="hidden sm:inline">Ask</span>
                <Send className="size-4" aria-hidden />
                <span className="sr-only">Send to Genie</span>
              </button>
            </div>
            <p className="mt-2 px-2 text-[11px] text-muted-foreground">
              Enter to ask · Shift + Enter for a new line · Answers follow your table rules.
            </p>
          </form>
        </section>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-3xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                <Settings2 className="size-4 text-primary" aria-hidden />
                Table rules
              </h2>
              <button
                type="button"
                onClick={openPrefs}
                className="text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                Edit
              </button>
            </div>
            <dl className="mt-4 flex flex-col gap-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">City</dt>
                <dd>{preferences.city}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Diet</dt>
                <dd>{preferences.diet === 'nonveg' ? 'No filter' : DIET_LABEL[preferences.diet]}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Avoiding</dt>
                <dd className="text-right">
                  {preferences.allergens.length
                    ? preferences.allergens.map((allergen) => ALLERGEN_LABEL[allergen]).join(', ')
                    : 'Nothing'}
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Every suggestion is filtered against these before Genie replies. A dish request that breaks them is
              refused, with a safe alternative offered instead.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-3xl border border-border bg-surface/50 p-5 text-sm">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              What you can ask
            </h2>
            <ul className="flex flex-col gap-2 text-muted-foreground">
              <li><span className="text-foreground">Menus</span> — “does Sweet House 6 have anything under ₹150?”</li>
              <li><span className="text-foreground">Kitchens</span> — open now, hours, ratings, delivery time</li>
              <li><span className="text-foreground">Diet</span> — vegetarian, eggetarian, Jain</li>
              <li><span className="text-foreground">Allergens</span> — “no peanuts”, “dairy-free”, “allergic to soy”</li>
              <li><span className="text-foreground">Budget</span> — “under ₹300”</li>
              <li><span className="text-foreground">Timing</span> — “in 30 minutes”</li>
              <li><span className="text-foreground">Heat</span> — “spicy”, “mild”, “light”</li>
              <li><span className="text-foreground">Follow-ups</span> — “make it two”, “something cheaper”</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  )
}
