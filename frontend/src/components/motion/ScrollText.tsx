import { useEffect, useRef } from 'react'
import { REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { clamp } from '../../lib/clamp'
import { cn } from '../../lib/cn'
import { onFrame } from '../../lib/frame'

/** Words light up as the paragraph scrolls through the viewport. Fully readable without motion. */
export function ScrollText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const words = text.split(/\s+/).filter(Boolean)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia(REDUCED_MOTION).matches) return
    el.dataset.armed = 'true'
    const spans = el.querySelectorAll('.w')
    let shown = -1
    const stop = onFrame(
      () => {
        const rect = el.getBoundingClientRect()
        const height = window.innerHeight
        const progress = (height * 0.82 - rect.top) / (height * 0.42 + rect.height * 0.7)
        return Math.round(clamp(progress, 0, 1) * spans.length)
      },
      (lit) => {
        if (lit === shown) return
        shown = lit
        spans.forEach((span, index) => span.classList.toggle('on', index < lit))
      },
    )
    return () => {
      stop()
      delete el.dataset.armed
    }
  }, [text])

  return (
    <p ref={ref} className={cn('scroll-text', className)}>
      {words.map((word, index) => (
        <span key={index}>
          <span className="w">{word}</span>{' '}
        </span>
      ))}
    </p>
  )
}
