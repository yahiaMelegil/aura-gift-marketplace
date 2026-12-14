import { useRef, type PointerEvent, type ReactNode } from 'react'
import { FINE_POINTER, REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { cn } from '../../lib/cn'

const clamp = (n: number) => Math.min(1, Math.max(0, n))

type Props = { children: ReactNode; className?: string; max?: number }

/** Pointer-driven 3D tilt with a moving highlight. Touch and reduced-motion get a still card. */
export function Tilt({ children, className, max = 6 }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    if (!window.matchMedia(FINE_POINTER).matches || window.matchMedia(REDUCED_MOTION).matches)
      return
    const rect = el.getBoundingClientRect()
    const x = clamp((event.clientX - rect.left) / rect.width)
    const y = clamp((event.clientY - rect.top) / rect.height)
    el.dataset.tilting = 'true'
    el.style.setProperty('--rx', `${((0.5 - y) * max * 2).toFixed(2)}deg`)
    el.style.setProperty('--ry', `${((x - 0.5) * max * 2).toFixed(2)}deg`)
    el.style.setProperty('--gx', `${(x * 100).toFixed(1)}%`)
    el.style.setProperty('--gy', `${(y * 100).toFixed(1)}%`)
  }
  const onLeave = () => {
    const el = ref.current
    if (!el) return
    el.dataset.tilting = 'false'
    el.style.removeProperty('--rx')
    el.style.removeProperty('--ry')
  }

  return (
    <div
      ref={ref}
      className={cn('tilt', className)}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
      <span className="tilt-glare" aria-hidden="true" />
    </div>
  )
}
