'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, Bike, Check, Clock, Minus, Plus, ShieldAlert, ShoppingBag, Sparkles, X } from 'lucide-react'
import { useStore, type CartLine } from '@/components/store-provider'
import { VegMark } from '@/components/veg-mark'
import { useModal } from '@/hooks/use-modal'
import { ALLERGEN_LABEL, DIET_LABEL, inr } from '@/lib/labels'
import { checkFacts } from '@/lib/safety'
import type { Preferences } from '@/lib/types'
import { cn } from '@/lib/utils'

const STAGES = [
  { key: 'PLACED', label: 'Placed', detail: 'The kitchen has your order.', at: 0 },
  { key: 'ACCEPTED', label: 'Accepted', detail: 'The kitchen accepted it.', at: 8 },
  { key: 'PREPARING', label: 'Preparing', detail: 'Your food is on the fire.', at: 20 },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for delivery', detail: 'A rider picked it up.', at: 38 },
  { key: 'DELIVERED', label: 'Delivered', detail: 'Enjoy every bite.', at: 62 },
]

function rulesSummary(preferences: Preferences): string {
  const parts: string[] = []
  if (preferences.diet !== 'nonveg') parts.push(`${DIET_LABEL[preferences.diet]} only`)
  if (preferences.allergens.length) {
    parts.push(`free of ${preferences.allergens.map((allergen) => ALLERGEN_LABEL[allergen].toLowerCase()).join(' and ')}`)
  }
  return parts.length ? parts.join(', ') : 'no diet or allergen filters'
}

function OrderTimeline({ placedAt, etaMinutes }: { placedAt: number; etaMinutes: number }) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const tick = () => setElapsed(Math.floor((Date.now() - placedAt) / 1000))
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [placedAt])

  const lastIndex = STAGES.length - 1
  const currentIndex = STAGES.reduce((found, stage, index) => (elapsed >= stage.at ? index : found), 0)
  const delivered = currentIndex === lastIndex
  const progress = Math.min(100, Math.round((elapsed / STAGES[lastIndex].at) * 100))

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="inline-flex items-center gap-2 font-medium">
          {delivered ? <Check className="size-4 text-veg" aria-hidden /> : <Clock className="size-4 text-primary" aria-hidden />}
          {delivered ? 'Delivered' : `Arriving in about ${etaMinutes} min`}
        </span>
        <span className="text-xs text-muted-foreground tabular-nums">{Math.min(100, progress)}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Order progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, progress)}
        className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-surface-2"
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out" style={{ width: `${progress}%` }} />
      </div>

      <ol className="mt-5">
        {STAGES.map((stage, index) => {
          const done = index < currentIndex || delivered
          const current = index === currentIndex && !delivered
          return (
            <li key={stage.key} className="flex gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    'grid size-6 place-items-center rounded-full border text-[10px] font-bold',
                    done || current
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-surface text-muted-foreground',
                  )}
                >
                  {done ? <Check className="size-3.5" aria-hidden /> : current ? '•' : index + 1}
                </span>
                {index < lastIndex && (
                  <span className={cn('my-1 w-px flex-1', index < currentIndex ? 'bg-primary' : 'bg-border')} />
                )}
              </div>
              <div className={cn('pb-5', index === lastIndex && 'pb-0')}>
                <p className={cn('text-sm', current ? 'font-semibold text-foreground' : done ? 'text-foreground/85' : 'text-muted-foreground')}>
                  {stage.label}
                  {current && <span className="sr-only"> (current status)</span>}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{stage.detail}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function QuantityStepper({ line }: { line: CartLine }) {
  const { setQuantity, addToCart } = useStore()
  return (
    <div className="inline-flex h-8 items-center rounded-full border border-border bg-surface-2">
      <button
        type="button"
        onClick={() => setQuantity(line.dish.id, line.quantity - 1)}
        aria-label={line.quantity === 1 ? `Remove ${line.dish.name}` : `Reduce quantity of ${line.dish.name}`}
        className="grid size-8 place-items-center rounded-full text-foreground transition-colors hover:text-primary"
      >
        <Minus className="size-3.5" aria-hidden />
      </button>
      <span className="min-w-5 text-center text-sm font-semibold tabular-nums">{line.quantity}</span>
      <button
        type="button"
        onClick={() => addToCart(line.dish, 1)}
        aria-label={`Increase quantity of ${line.dish.name}`}
        className="grid size-8 place-items-center rounded-full text-foreground transition-colors hover:text-primary"
      >
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  )
}

export function CartDrawer() {
  const {
    cartOpen,
    closeCart,
    lines,
    restaurantName,
    subtotal,
    deliveryFee,
    total,
    itemCount,
    removeLine,
    clearCart,
    placeOrder,
    order,
    dismissOrder,
    preferences,
    pendingSwap,
    acceptSwap,
    dismissSwap,
    openCart,
  } = useStore()

  const panelRef = useModal(cartOpen, closeCart)
  const swapRef = useModal(pendingSwap !== null, dismissSwap)

  const blockedLines = lines.filter((line) => !checkFacts(line.dish, preferences).safe)
  const etaMinutes = lines.length ? Math.max(...lines.map((line) => line.dish.etaMinutes)) + 4 : 0

  const removeBlocked = () => {
    blockedLines.forEach((line) => removeLine(line.dish.id))
  }

  return (
    <>
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close cart"
            onClick={closeCart}
            className="absolute inset-0 animate-fade bg-background/70 backdrop-blur-sm"
          />
          <aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
            className="relative z-10 flex h-full w-full max-w-md animate-slide-in flex-col border-l border-border bg-card shadow-[-24px_0_70px_-24px_rgba(0,0,0,0.85)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border/80 px-6 py-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                  {order ? 'Order in progress' : 'Your order'}
                </p>
                <h2 id="cart-title" className="mt-1 text-2xl">
                  {order ? order.lines[0].dish.restaurantName : restaurantName ?? 'Basket'}
                </h2>
                {!order && lines.length > 0 && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {itemCount} item{itemCount === 1 ? '' : 's'} · one kitchen per order
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close cart"
                className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:text-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            {order ? (
              <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-6">
                <div className="animate-pop rounded-3xl border border-primary/30 bg-primary/10 p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                      <Check className="size-5" aria-hidden />
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Order {order.id}</p>
                      <p className="text-lg font-medium">{order.lines[0].dish.restaurantName} is on it</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-muted-foreground">
                    {order.lines.reduce((sum, line) => sum + line.quantity, 0)} items · {inr(order.total)} ·{' '}
                    {preferences.city}
                  </p>
                </div>

                <OrderTimeline placedAt={order.placedAt} etaMinutes={order.etaMinutes} />

                <div className="flex flex-col gap-2 rounded-2xl border border-border bg-surface/70 p-4 text-sm">
                  {order.lines.map((line) => (
                    <div key={line.dish.id} className="flex justify-between gap-3">
                      <span className="text-foreground/90">
                        {line.quantity} × {line.dish.name}
                      </span>
                      <span className="tabular-nums text-muted-foreground">{inr(line.dish.price * line.quantity)}</span>
                    </div>
                  ))}
                  <div className="mt-1 flex justify-between gap-3 border-t border-border/70 pt-2 font-semibold">
                    <span>Paid on delivery</span>
                    <span className="tabular-nums">{inr(order.total)}</span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  This preview fast-forwards the kitchen lifecycle in your browser — placed, accepted, preparing,
                  out for delivery, delivered. No payment was taken and nothing was sent to a kitchen.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    dismissOrder()
                    closeCart()
                  }}
                  className="inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Done
                </button>
              </div>
            ) : lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
                <span className="grid size-16 place-items-center rounded-full border border-border bg-surface text-muted-foreground">
                  <ShoppingBag className="size-7" aria-hidden />
                </span>
                <div>
                  <p className="font-display text-2xl">Nothing in the basket yet</p>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Browse a kitchen, or tell Genie what you feel like and it will pick dishes that clear your
                    table rules.
                  </p>
                </div>
                <div className="flex w-full flex-col gap-2">
                  <Link
                    href="/genie"
                    onClick={closeCart}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    <Sparkles className="size-4" aria-hidden />
                    Ask Genie
                  </Link>
                  <Link
                    href="/restaurants"
                    onClick={closeCart}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border px-5 text-sm font-medium text-foreground transition-colors hover:border-primary/50"
                  >
                    Browse kitchens
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <ul className="flex-1 overflow-y-auto px-6">
                  {lines.map((line) => {
                    const safety = checkFacts(line.dish, preferences)
                    return (
                      <li key={line.dish.id} className="flex gap-3 border-b border-border/70 py-4 last:border-b-0">
                        <VegMark vegType={line.dish.vegType} className="mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium leading-snug">{line.dish.name}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {inr(line.dish.price)} each · ~{line.dish.etaMinutes} min
                          </p>
                          {!safety.safe && (
                            <p className="mt-2 inline-flex items-start gap-1.5 rounded-lg bg-brick/10 px-2 py-1 text-xs font-medium text-brick">
                              <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                              Blocked now: {safety.reasons.join(', ')}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-2">
                          <QuantityStepper line={line} />
                          <span className="text-sm font-semibold tabular-nums">
                            {inr(line.dish.price * line.quantity)}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </ul>

                <div className="border-t border-border/80 px-6 py-5">
                  {blockedLines.length > 0 && (
                    <div className="mb-4 rounded-2xl border border-brick/40 bg-brick/10 p-4">
                      <p className="flex items-center gap-2 text-sm font-semibold text-brick">
                        <ShieldAlert className="size-4" aria-hidden />
                        {blockedLines.length} item{blockedLines.length === 1 ? '' : 's'} clash with your table rules
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        Your rules are {rulesSummary(preferences)}. Remove those dishes or change your rules to
                        continue.
                      </p>
                      <button
                        type="button"
                        onClick={removeBlocked}
                        className="mt-3 inline-flex h-9 items-center rounded-full border border-brick/50 px-4 text-xs font-semibold text-brick transition-colors hover:bg-brick/10"
                      >
                        Remove blocked items
                      </button>
                    </div>
                  )}

                  <dl className="flex flex-col gap-2 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Subtotal</dt>
                      <dd className="tabular-nums">{inr(subtotal)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">
                        Delivery
                        {deliveryFee === 0 && subtotal > 0 && (
                          <span className="ml-2 rounded-full bg-veg/12 px-2 py-0.5 text-[11px] font-medium text-veg">
                            Free
                          </span>
                        )}
                      </dt>
                      <dd className="tabular-nums">{deliveryFee === 0 ? '₹0' : inr(deliveryFee)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-3">
                      <dt className="font-display text-lg">Total</dt>
                      <dd className="font-display text-2xl tabular-nums">{inr(total)}</dd>
                    </div>
                  </dl>

                  <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                    <Bike className="size-4 text-primary" aria-hidden />
                    Arrives in about {etaMinutes} min to {preferences.city} city centre
                  </p>

                  <button
                    type="button"
                    onClick={placeOrder}
                    disabled={blockedLines.length > 0}
                    className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Place order · {inr(total)}
                    <ArrowRight className="size-4" aria-hidden />
                  </button>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={clearCart}
                      className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
                    >
                      Clear basket
                    </button>
                    <p className="text-right text-[11px] leading-snug text-muted-foreground">
                      Preview build — orders are simulated, not sent.
                    </p>
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {pendingSwap && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-4">
          <button
            type="button"
            aria-label="Keep current basket"
            onClick={dismissSwap}
            className="absolute inset-0 animate-fade bg-background/75 backdrop-blur-sm"
          />
          <div
            ref={swapRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="swap-title"
            aria-describedby="swap-detail"
            className="relative z-10 w-full max-w-md animate-sheet-up rounded-t-3xl border border-border bg-card p-6 shadow-2xl md:animate-pop md:rounded-3xl"
          >
            <span className="grid size-11 place-items-center rounded-full bg-primary/12 text-primary">
              <ShoppingBag className="size-5" aria-hidden />
            </span>
            <h2 id="swap-title" className="mt-4 text-2xl">
              Start a new order from {pendingSwap.dish.restaurantName}?
            </h2>
            <p id="swap-detail" className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Your basket holds dishes from {pendingSwap.currentRestaurant}. Twiggy sends one kitchen per order, so
              adding {pendingSwap.dish.name} replaces that basket.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
              <button
                type="button"
                onClick={() => {
                  acceptSwap()
                  openCart()
                }}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Start new order
              </button>
              <button
                type="button"
                onClick={dismissSwap}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-border px-5 text-sm font-medium text-foreground transition-colors hover:border-primary/50"
              >
                Keep my basket
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
