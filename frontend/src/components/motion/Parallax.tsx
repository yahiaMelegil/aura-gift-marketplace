import { useEffect, useRef, type ReactNode } from 'react'
import { REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { cn } from '../../lib/cn'
import { onFrame } from '../../lib/frame'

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
    let stop: (() => void) | null = null
    const follow = () =>
      onFrame(
        () => {
          const rect = el.getBoundingClientRect()
          const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight
          const limit = rect.height * intensity
          return Math.max(-limit, Math.min(limit, -offset * limit * 1.6))
        },
        (y) => {
          target.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`
        },
      )
    // Followed, and kept on its own layer, only while it is on screen.
    const observer = new IntersectionObserver(([entry]) => {
      stop?.()
      stop = entry.isIntersecting ? follow() : null
      target.style.willChange = entry.isIntersecting ? 'transform' : ''
    })
    observer.observe(el)
    return () => {
      observer.disconnect()
      stop?.()
    }
  }, [intensity])

  return (
    <div ref={wrap} className={cn('overflow-hidden', className)}>
      <div ref={layer} className="h-full w-full scale-[1.12]">
        {children}
      </div>
    </div>
  )
}
