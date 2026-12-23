import { cn } from '../../lib/cn'

const TONES = {
  good: 'border-secondary bg-secondary/25 text-foreground',
  neutral: 'border-border bg-accent text-accent-foreground',
  warning: 'border-destructive/40 bg-destructive/10 text-destructive',
}

/** A state in words; the colour only repeats it. */
export function StatusBadge({
  tone = 'neutral',
  children,
}: {
  tone?: keyof typeof TONES
  children: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        TONES[tone],
      )}
    >
      {children}
    </span>
  )
}
