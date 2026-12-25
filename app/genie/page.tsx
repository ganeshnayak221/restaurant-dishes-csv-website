import type { Metadata } from 'next'
import { GenieExperience } from '@/components/genie/genie-experience'
import { GENIE_STARTERS, runGenie, type GenieResponse } from '@/lib/genie'
import { DEFAULT_PREFERENCES, preferencesFromParams } from '@/lib/preferences'
import type { Preferences } from '@/lib/types'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Genie',
  description:
    'Describe your craving in one line. Genie reads 3,000 dishes against your diet, allergens, budget and delivery time, then proposes a safe plate.',
}

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function GeniePage({ searchParams }: PageProps) {
  const params = await searchParams
  const rawQuery = Array.isArray(params.q) ? params.q[0] : params.q
  const initialQuery = rawQuery ? rawQuery.slice(0, 400).trim() : undefined

  const hasPreferenceParams = params.city !== undefined || params.diet !== undefined || params.avoid !== undefined
  const urlPreferences: Preferences | null = hasPreferenceParams ? preferencesFromParams(params) : null
  const preferences = urlPreferences ?? DEFAULT_PREFERENCES

  const initialResponse: GenieResponse | null = initialQuery ? runGenie({ message: initialQuery, preferences }) : null

  return (
    <GenieExperience
      starters={GENIE_STARTERS}
      initialQuery={initialQuery}
      initialResponse={initialResponse}
      syncPreferences={urlPreferences}
    />
  )
}
