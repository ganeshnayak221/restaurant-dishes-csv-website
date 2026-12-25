'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { useStore } from '@/components/store-provider'
import { preferencesToParams } from '@/lib/preferences'

/** Deep link into Genie that carries the diner's current table rules with the prompt. */
export function AskGenieLink({
  prompt,
  className,
  children,
}: {
  prompt: string
  className?: string
  children: ReactNode
}) {
  const { preferences } = useStore()
  const params = preferencesToParams(preferences)
  params.set('q', prompt)

  return (
    <Link href={`/genie?${params.toString()}`} className={className}>
      {children}
    </Link>
  )
}
