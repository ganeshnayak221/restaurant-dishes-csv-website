import Link from 'next/link'
import { ArrowRight, RotateCcw } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-2xl flex-col items-center justify-center gap-5 px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">404 · Off the menu</p>
      <h1 className="text-balance text-5xl">This page isn&apos;t in our kitchen.</h1>
      <p className="max-w-md text-pretty leading-relaxed text-muted-foreground">
        The link may be old, or the dish rotated off the menu. Head back to the kitchens list, or ask Genie for a
        pick.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <RotateCcw className="size-4" aria-hidden />
          Back home
        </Link>
        <Link
          href="/restaurants"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-medium transition-colors hover:border-primary/50"
        >
          Browse kitchens
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  )
}
