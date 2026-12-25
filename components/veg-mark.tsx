import type { VegType } from '@/lib/types'
import { cn } from '@/lib/utils'

const TONE: Record<VegType, { box: string; mark: string; label: string }> = {
  veg: { box: 'border-veg', mark: 'bg-veg', label: 'Vegetarian' },
  egg: { box: 'border-amber', mark: 'bg-amber', label: 'Contains egg' },
  nonveg: { box: 'border-brick', mark: 'bg-brick', label: 'Non-vegetarian' },
}

/** Indian veg / egg / non-veg mark: dot for veg, triangle for non-veg. */
export function VegMark({ vegType, className }: { vegType: VegType; className?: string }) {
  const tone = TONE[vegType]
  return (
    <span
      role="img"
      aria-label={tone.label}
      title={tone.label}
      className={cn(
        'inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] bg-background',
        tone.box,
        className,
      )}
    >
      {vegType === 'nonveg' ? (
        <span aria-hidden className="size-0 border-x-[3.5px] border-b-[6px] border-x-transparent border-b-brick" />
      ) : (
        <span aria-hidden className={cn('size-1.5 rounded-full', tone.mark)} />
      )}
    </span>
  )
}
