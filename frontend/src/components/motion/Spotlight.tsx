import { useRef, type PointerEvent, type ReactNode } from 'react'
import { REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { cn } from '../../lib/cn'

/** A warm light that follows the pointer across a dark surface. */
export function Spotlight({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el || window.matchMedia(REDUCED_MOTION).matches) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--mx', `${(event.clientX - rect.left).toFixed(0)}px`)
    el.style.setProperty('--my', `${(event.clientY - rect.top).toFixed(0)}px`)
    el.dataset.lit = 'true'
  }
  const onLeave = () => {
    if (ref.current) ref.current.dataset.lit = 'false'
  }

  return (
    <div
      ref={ref}
      className={cn('spotlight', className)}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </div>
  )
}
