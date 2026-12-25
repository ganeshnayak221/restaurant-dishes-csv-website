import { spiceWord } from '@/lib/labels'
import { cn } from '@/lib/utils'

export function SpiceMeter({
  level,
  showLabel = true,
  className,
}: {
  level: number
  showLabel?: boolean
  className?: string
}) {
  const clamped = Math.max(0, Math.min(5, Math.round(level)))
  return (
    <span
      className={cn('inline-flex items-center gap-1.5', className)}
      title={`Spice level ${clamped} of 5 — ${spiceWord(clamped)}`}
    >
      <span className="sr-only">{`Spice level ${clamped} of 5, ${spiceWord(clamped)}`}</span>
      <span aria-hidden className="flex items-center gap-[3px]">
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={cn('h-1 w-2.5 rounded-full', step <= clamped ? 'bg-primary' : 'bg-foreground/12')}
          />
        ))}
      </span>
      {showLabel && (
        <span aria-hidden className="text-xs text-muted-foreground">
          {spiceWord(clamped)}
        </span>
      )}
    </span>
  )
}
