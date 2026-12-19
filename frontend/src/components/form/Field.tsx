import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** A label, a control and its announced error. The control sets aria-describedby to `${id}-error`. */
export function Field({
  id,
  label,
  error,
  children,
  className,
  reserve,
}: {
  id: string
  label: string
  error?: string
  children: ReactNode
  className?: string
  /** Keeps the line of the error free, so the rows do not jump when it appears. */
  reserve?: boolean
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      {children}
      <div className={reserve ? 'min-h-6' : undefined}>
        {error && (
          <p
            id={`${id}-error`}
            role="alert"
            className={cn(
              'animate-in fade-in slide-in-from-top-1 mt-1.5 text-xs text-destructive duration-300',
            )}
          >
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
