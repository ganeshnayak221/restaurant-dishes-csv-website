'use client'

import { Check, RotateCcw, X } from 'lucide-react'
import { useStore } from '@/components/store-provider'
import { useModal } from '@/hooks/use-modal'
import { ALLERGEN_LABEL, DIET_LABEL } from '@/lib/labels'
import { DEFAULT_PREFERENCES } from '@/lib/preferences'
import { ALLERGENS, CITIES, type Allergen, type Diet } from '@/lib/types'
import { cn } from '@/lib/utils'

const DIET_OPTIONS: { value: Diet; label: string; hint: string }[] = [
  { value: 'nonveg', label: 'Everything', hint: DIET_LABEL.nonveg },
  { value: 'veg', label: 'Vegetarian', hint: 'Veg dishes only' },
  { value: 'eggetarian', label: 'Eggetarian', hint: 'Veg and egg' },
  { value: 'jain', label: 'Jain', hint: 'Jain-friendly veg' },
]

const optionClass = (selected: boolean) =>
  cn(
    'rounded-xl border px-3 py-2.5 text-left text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
    selected
      ? 'border-primary bg-primary/12 text-foreground'
      : 'border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground',
  )

const chipClass = (selected: boolean) =>
  cn(
    'inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50',
    selected
      ? 'border-veg/60 bg-veg/12 text-veg'
      : 'border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground',
  )

export function PreferencesDialog() {
  const { prefsOpen, closePrefs, preferences, updatePreferences } = useStore()
  const panelRef = useModal(prefsOpen, closePrefs)

  if (!prefsOpen) return null

  const toggleAllergen = (allergen: Allergen) => {
    const next = preferences.allergens.includes(allergen)
      ? preferences.allergens.filter((item) => item !== allergen)
      : [...preferences.allergens, allergen]
    updatePreferences({ allergens: next })
  }

  const isDefault =
    preferences.city === DEFAULT_PREFERENCES.city &&
    preferences.diet === DEFAULT_PREFERENCES.diet &&
    preferences.allergens.length === 0

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4">
      <button
        type="button"
        aria-label="Close table rules"
        onClick={closePrefs}
        className="absolute inset-0 animate-fade bg-background/70 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="prefs-title"
        className="relative z-10 flex max-h-[90dvh] w-full max-w-lg animate-sheet-up flex-col overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl md:animate-pop md:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border/80 px-6 py-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Your table rules</p>
            <h2 id="prefs-title" className="mt-1 text-2xl">
              Set the guardrails
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Menus, Genie and your basket all check these before anything reaches you.
            </p>
          </div>
          <button
            type="button"
            onClick={closePrefs}
            aria-label="Close table rules"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-7 overflow-y-auto px-6 py-6">
          <section aria-labelledby="prefs-city">
            <h3 id="prefs-city" className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Delivery city
            </h3>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {CITIES.map((city) => (
                <button
                  key={city}
                  type="button"
                  aria-pressed={preferences.city === city}
                  onClick={() => updatePreferences({ city })}
                  className={cn(optionClass(preferences.city === city), 'text-center font-medium')}
                >
                  {city}
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="prefs-diet">
            <h3 id="prefs-diet" className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Diet
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">Genie only suggests dishes that pass this rule.</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {DIET_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={preferences.diet === option.value}
                  onClick={() => updatePreferences({ diet: option.value })}
                  className={optionClass(preferences.diet === option.value)}
                >
                  <span className="block font-medium">{option.label}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">{option.hint}</span>
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="prefs-allergens">
            <h3
              id="prefs-allergens"
              className="font-sans text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground"
            >
              Allergens to avoid
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Dishes that list these are blocked outright, not just flagged.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {ALLERGENS.map((allergen) => {
                const selected = preferences.allergens.includes(allergen)
                return (
                  <button
                    key={allergen}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleAllergen(allergen)}
                    className={chipClass(selected)}
                  >
                    {selected && <Check className="size-3.5" aria-hidden />}
                    {ALLERGEN_LABEL[allergen]}
                  </button>
                )
              })}
            </div>
          </section>

          <p className="rounded-2xl border border-border bg-surface/70 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            Basket items are re-checked whenever these rules change. If something no longer passes, it shows up
            as blocked in your cart.
          </p>
        </div>

        <div className="flex items-center gap-3 border-t border-border/80 px-6 py-4">
          {!isDefault && (
            <button
              type="button"
              onClick={() => updatePreferences({ ...DEFAULT_PREFERENCES })}
              className="inline-flex h-11 items-center gap-1.5 rounded-full border border-border px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw className="size-4" aria-hidden />
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={closePrefs}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Check className="size-4" aria-hidden />
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
