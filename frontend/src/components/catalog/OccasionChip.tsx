import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/**
 * A toggle shaped like a gift tag: cut corners and a thin champagne edge; the chosen one is burgundy
 * with ivory text. `hole` adds the small punched hole of a gift tag. One button, so the focus outline
 * is never clipped by the shape (that lives on pseudo layers, see `.occasion-chip`).
 */
export function OccasionChip({
  pressed,
  onClick,
  hole,
  className,
  children,
}: {
  pressed: boolean
  onClick: () => void
  hole?: boolean
  className?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn('occasion-chip', className)}
    >
      {hole && <span className="chip-hole" aria-hidden="true" />}
      {children}
    </button>
  )
}
