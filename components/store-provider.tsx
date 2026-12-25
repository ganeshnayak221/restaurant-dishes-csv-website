'use client'

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { DEFAULT_PREFERENCES, sanitizePreferences } from '@/lib/preferences'
import type { DishView, Preferences } from '@/lib/types'

export const DELIVERY_FEE = 29
export const FREE_DELIVERY_OVER = 499
const MAX_LINE_QUANTITY = 30

export interface CartLine {
  dish: DishView
  quantity: number
}

export interface PendingSwap {
  dish: DishView
  quantity: number
  currentRestaurant: string
}

export interface PlacedOrder {
  id: string
  lines: CartLine[]
  subtotal: number
  deliveryFee: number
  total: number
  etaMinutes: number
  placedAt: number
}

interface StoreValue {
  preferences: Preferences
  updatePreferences: (patch: Partial<Preferences>) => void
  replacePreferences: (next: Preferences) => void

  lines: CartLine[]
  restaurantName: string | null
  itemCount: number
  subtotal: number
  deliveryFee: number
  total: number
  addToCart: (dish: DishView, quantity?: number) => void
  setQuantity: (dishId: string, quantity: number) => void
  removeLine: (dishId: string) => void
  clearCart: () => void
  pendingSwap: PendingSwap | null
  acceptSwap: () => void
  dismissSwap: () => void

  order: PlacedOrder | null
  placeOrder: () => void
  dismissOrder: () => void

  cartOpen: boolean
  openCart: () => void
  closeCart: () => void
  prefsOpen: boolean
  openPrefs: () => void
  closePrefs: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

function clampQuantity(value: number): number {
  return Math.max(1, Math.min(MAX_LINE_QUANTITY, Math.floor(value)))
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES)
  const [lines, setLines] = useState<CartLine[]>([])
  const [pendingSwap, setPendingSwap] = useState<PendingSwap | null>(null)
  const [order, setOrder] = useState<PlacedOrder | null>(null)
  const [cartOpen, setCartOpen] = useState(false)
  const [prefsOpen, setPrefsOpen] = useState(false)

  const updatePreferences = useCallback((patch: Partial<Preferences>) => {
    setPreferences((current) => sanitizePreferences({ ...current, ...patch }))
  }, [])

  const replacePreferences = useCallback((next: Preferences) => {
    setPreferences(sanitizePreferences(next))
  }, [])

  const addToCart = useCallback(
    (dish: DishView, quantity = 1) => {
      const otherKitchen = lines.find((line) => line.dish.restaurantId !== dish.restaurantId)
      if (otherKitchen) {
        setPendingSwap({ dish, quantity: clampQuantity(quantity), currentRestaurant: otherKitchen.dish.restaurantName })
        return
      }
      setLines((current) => {
        const existing = current.find((line) => line.dish.id === dish.id)
        if (existing) {
          return current.map((line) =>
            line.dish.id === dish.id
              ? { ...line, quantity: Math.min(MAX_LINE_QUANTITY, line.quantity + quantity) }
              : line,
          )
        }
        return [...current, { dish, quantity: clampQuantity(quantity) }]
      })
    },
    [lines],
  )

  const setQuantity = useCallback((dishId: string, quantity: number) => {
    setLines((current) => {
      if (quantity < 1) return current.filter((line) => line.dish.id !== dishId)
      return current.map((line) => (line.dish.id === dishId ? { ...line, quantity: clampQuantity(quantity) } : line))
    })
  }, [])

  const removeLine = useCallback((dishId: string) => {
    setLines((current) => current.filter((line) => line.dish.id !== dishId))
  }, [])

  const clearCart = useCallback(() => setLines([]), [])

  const acceptSwap = useCallback(() => {
    if (!pendingSwap) return
    setLines([{ dish: pendingSwap.dish, quantity: clampQuantity(pendingSwap.quantity) }])
    setPendingSwap(null)
  }, [pendingSwap])

  const dismissSwap = useCallback(() => setPendingSwap(null), [])

  const subtotal = useMemo(() => lines.reduce((sum, line) => sum + line.dish.price * line.quantity, 0), [lines])
  const deliveryFee = subtotal === 0 || subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE
  const total = subtotal + deliveryFee
  const itemCount = useMemo(() => lines.reduce((sum, line) => sum + line.quantity, 0), [lines])

  const placeOrder = useCallback(() => {
    if (!lines.length) return
    const etaMinutes = Math.max(...lines.map((line) => line.dish.etaMinutes)) + 4
    const fee = subtotal >= FREE_DELIVERY_OVER ? 0 : DELIVERY_FEE
    setOrder({
      id: `TG-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      lines,
      subtotal,
      deliveryFee: fee,
      total: subtotal + fee,
      etaMinutes,
      placedAt: Date.now(),
    })
    setLines([])
    setPendingSwap(null)
    setCartOpen(true)
  }, [lines, subtotal])

  const dismissOrder = useCallback(() => setOrder(null), [])
  const openCart = useCallback(() => setCartOpen(true), [])
  const closeCart = useCallback(() => setCartOpen(false), [])
  const openPrefs = useCallback(() => setPrefsOpen(true), [])
  const closePrefs = useCallback(() => setPrefsOpen(false), [])

  const value = useMemo<StoreValue>(
    () => ({
      preferences,
      updatePreferences,
      replacePreferences,
      lines,
      restaurantName: lines[0]?.dish.restaurantName ?? null,
      itemCount,
      subtotal,
      deliveryFee,
      total,
      addToCart,
      setQuantity,
      removeLine,
      clearCart,
      pendingSwap,
      acceptSwap,
      dismissSwap,
      order,
      placeOrder,
      dismissOrder,
      cartOpen,
      openCart,
      closeCart,
      prefsOpen,
      openPrefs,
      closePrefs,
    }),
    [
      preferences,
      updatePreferences,
      replacePreferences,
      lines,
      itemCount,
      subtotal,
      deliveryFee,
      total,
      addToCart,
      setQuantity,
      removeLine,
      clearCart,
      pendingSwap,
      acceptSwap,
      dismissSwap,
      order,
      placeOrder,
      dismissOrder,
      cartOpen,
      openCart,
      closeCart,
      prefsOpen,
      openPrefs,
      closePrefs,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore must be used inside StoreProvider')
  return value
}
