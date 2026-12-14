import { useEffect, useRef, type ReactNode } from 'react'
import { REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { cn } from '../../lib/cn'

type Props = {
  children: ReactNode
  className?: string
  /** Max travel as a fraction of the wrapper height. */
  intensity?: number
}

/** The inner layer drifts slower than the page while the wrapper clips it. */
export function Parallax({ children, className, intensity = 0.05 }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = wrap.current
    const target = layer.current
    if (!el || !target || window.matchMedia(REDUCED_MOTION).matches) return
    if (!('IntersectionObserver' in window)) return
    let frame = 0
    let visible = false
    const update = () => {
      frame = 0
      const rect = el.getBoundingClientRect()
      const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight
      const limit = rect.height * intensity
      const y = Math.max(-limit, Math.min(limit, -offset * limit * 1.6))
      target.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`
    }
    const schedule = () => {
      if (visible && !frame) frame = requestAnimationFrame(update)
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      schedule()
    })
    observer.observe(el)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [intensity])

  return (
    <div ref={wrap} className={cn('overflow-hidden', className)}>
      <div ref={layer} className="h-full w-full scale-[1.12] will-change-transform">
        {children}
      </div>
    </div>
  )
}
