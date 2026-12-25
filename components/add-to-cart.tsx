'use client'

import { Minus, Plus } from 'lucide-react'
import { useStore } from '@/components/store-provider'
import { checkFacts } from '@/lib/safety'
import type { DishView } from '@/lib/types'
import { cn } from '@/lib/utils'

interface AddToCartProps {
  dish: DishView
  suggestedQuantity?: number
  className?: string
}

export function AddToCart({ dish, suggestedQuantity = 1, className }: AddToCartProps) {
  const { lines, addToCart, setQuantity, preferences } = useStore()
  const safety = checkFacts(dish, preferences)
  const line = lines.find((item) => item.dish.id === dish.id)

  if (!dish.restaurantOpenNow) {
    return <span className={cn('text-xs text-muted-foreground', className)}>Closed now</span>
  }

  if (!safety.safe) {
    return (
      <span
        className={cn(
          'inline-flex h-9 items-center rounded-full border border-brick/40 bg-brick/10 px-3.5 text-xs font-semibold text-brick',
          className,
        )}
      >
        Blocked
        <span className="sr-only">{`— ${safety.reasons.join(', ')}. Change your table rules to add it.`}</span>
      </span>
    )
  }

  if (line) {
    const decreaseLabel = line.quantity === 1 ? `Remove ${dish.name} from cart` : `Reduce quantity of ${dish.name}`
    return (
      <div className={cn('inline-flex h-9 items-center rounded-full border border-border bg-surface-2', className)}>
        <button
          type="button"
          onClick={() => setQuantity(dish.id, line.quantity - 1)}
          aria-label={decreaseLabel}
          className="grid size-9 place-items-center rounded-full text-foreground transition-colors hover:text-primary"
        >
          <Minus className="size-4" aria-hidden />
        </button>
        <span className="min-w-6 text-center text-sm font-semibold tabular-nums">{line.quantity}</span>
        <button
          type="button"
          onClick={() => addToCart(dish, 1)}
          aria-label={`Increase quantity of ${dish.name}`}
          className="grid size-9 place-items-center rounded-full text-foreground transition-colors hover:text-primary"
        >
          <Plus className="size-4" aria-hidden />
        </button>
      </div>
    )
  }

  return (
    <button
      type="button"
      onClick={() => addToCart(dish, suggestedQuantity)}
      aria-label={`Add ${dish.name} to cart`}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
    >
      Add{suggestedQuantity > 1 ? ` × ${suggestedQuantity}` : ''}
      <Plus className="size-4" aria-hidden />
    </button>
  )
}
