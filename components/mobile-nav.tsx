'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, ShoppingBag, Sparkles, UtensilsCrossed } from 'lucide-react'
import { useStore } from '@/components/store-provider'
import { cn } from '@/lib/utils'

export function MobileNav() {
  const pathname = usePathname()
  const { openCart, itemCount } = useStore()

  const items = [
    { href: '/', label: 'Home', icon: Home, active: pathname === '/' },
    { href: '/restaurants', label: 'Kitchens', icon: UtensilsCrossed, active: pathname.startsWith('/restaurants') },
    { href: '/genie', label: 'Genie', icon: Sparkles, active: pathname.startsWith('/genie') },
  ]

  return (
    <nav
      aria-label="Primary mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                item.active ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <item.icon className="size-5" aria-hidden />
              {item.label}
            </Link>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={openCart}
            aria-label={`Open cart, ${itemCount} item${itemCount === 1 ? '' : 's'}`}
            className="flex w-full flex-col items-center gap-1 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors"
          >
            <span className="relative">
              <ShoppingBag className="size-5" aria-hidden />
              {itemCount > 0 && (
                <span className="absolute -right-2.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">
                  {itemCount}
                </span>
              )}
            </span>
            Cart
          </button>
        </li>
      </ul>
    </nav>
  )
}
