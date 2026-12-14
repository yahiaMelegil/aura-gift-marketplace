import { useEffect, useRef, type ReactNode } from 'react'
import { FINE_POINTER, REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { cn } from '../../lib/cn'

type Props = { children: ReactNode; className?: string; strength?: number }

/** Subtle pull toward the pointer. Fine pointers only. */
export function Magnetic({ children, className, strength = 0.22 }: Props) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia(REDUCED_MOTION).matches || !window.matchMedia(FINE_POINTER).matches)
      return
    const move = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect()
      const x = (event.clientX - (rect.left + rect.width / 2)) * strength
      const y = (event.clientY - (rect.top + rect.height / 2)) * strength
      el.style.transition = 'transform 0.25s ease-out'
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
    }
    const leave = () => {
      el.style.transition = 'transform 0.8s var(--ease-luxe)'
      el.style.transform = ''
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
    }
  }, [strength])

  return (
    <span ref={ref} className={cn('inline-block', className)}>
      {children}
    </span>
  )
}
