'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ArrowRight, Sparkles } from 'lucide-react'
import { useStore } from '@/components/store-provider'
import { preferencesToParams } from '@/lib/preferences'
import { cn } from '@/lib/utils'

const QUICK_PROMPTS = [
  'Something spicy under ₹300, no peanuts, vegetarian',
  'A light Jain lunch',
  'Chicken biryani for two',
  'A dessert under ₹150',
]

export function GenieBar({ className }: { className?: string }) {
  const router = useRouter()
  const { preferences } = useStore()
  const [value, setValue] = useState('')

  const ask = (message: string) => {
    const text = message.trim()
    if (!text) return
    const params = preferencesToParams(preferences)
    params.set('q', text)
    router.push(`/genie?${params.toString()}`)
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    ask(value)
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <form
        onSubmit={onSubmit}
        role="search"
        aria-label="Ask Genie for food"
        className="flex items-center gap-2 rounded-[1.6rem] border border-primary/35 bg-surface p-2 pl-4 shadow-[0_24px_70px_-28px_rgba(255,106,43,0.65)] transition-colors focus-within:border-primary"
      >
        <Sparkles className="ember-pulse size-5 shrink-0 text-primary" aria-hidden />
        <label htmlFor="genie-bar-input" className="sr-only">
          Tell Genie what you are craving
        </label>
        <input
          id="genie-bar-input"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Tell Genie what you're craving…"
          autoComplete="off"
          className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-lg"
        />
        <button
          type="submit"
          aria-label="Ask Genie"
          className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-5"
        >
          <span className="hidden sm:inline">Ask Genie</span>
          <ArrowRight className="size-4" aria-hidden />
        </button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Try:</span>
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => ask(prompt)}
            className="rounded-full border border-border bg-surface/60 px-3 py-1.5 text-xs text-foreground/85 transition-colors hover:border-primary/50 hover:text-foreground"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  )
}
