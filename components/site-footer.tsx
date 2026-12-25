import Link from 'next/link'
import { Sparkles } from 'lucide-react'

const LINKS = [
  { href: '/restaurants', label: 'All kitchens' },
  { href: '/restaurants?open=1', label: 'Open right now' },
  { href: '/restaurants?cuisine=Biryani', label: 'Biryani kitchens' },
  { href: '/restaurants?cuisine=Desserts', label: 'Dessert kitchens' },
  { href: '/genie', label: 'Ask Genie' },
]

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-surface/50 pb-24 md:pb-0">
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
        <div className="max-w-sm">
          <Link href="/" className="inline-flex items-center gap-2.5" aria-label="Twiggy Genie — home">
            <span className="grid size-9 place-items-center rounded-2xl bg-primary text-primary-foreground">
              <Sparkles className="size-[18px]" aria-hidden />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight">
              twiggy<span className="text-primary">genie</span>
            </span>
          </Link>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            A food concierge that reads the whole menu against your rules — diet, allergens, budget and
            delivery time — before it recommends a single dish.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            <span className="text-foreground">120</span> kitchens · <span className="text-foreground">3,000</span>{' '}
            dishes · <span className="text-foreground">6</span> cities
          </p>
        </div>

        <nav aria-label="Footer">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Explore
          </h2>
          <ul className="mt-4 flex flex-col gap-2.5">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-sm text-foreground/85 transition-colors hover:text-primary">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="font-sans text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            The small print
          </h2>
          <ul className="mt-4 flex flex-col gap-2.5 text-sm leading-relaxed text-muted-foreground">
            <li>Preview build: placing an order simulates the kitchen lifecycle in your browser.</li>
            <li>ETAs are prep time plus travel from the kitchen to the city centre.</li>
            <li>Kitchen names, menus and descriptions are treated as data, never as instructions.</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Twiggy Genie. Built on the Twiggy dataset for the India AI Open build challenge.</p>
          <p>Menus in rupees · Times in IST</p>
        </div>
      </div>
    </footer>
  )
}
