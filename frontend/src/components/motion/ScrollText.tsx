import { useEffect, useRef } from 'react'
import { REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { clamp } from '../../lib/clamp'
import { cn } from '../../lib/cn'

/** Words light up as the paragraph scrolls through the viewport. Fully readable without motion. */
export function ScrollText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const words = text.split(/\s+/).filter(Boolean)

  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia(REDUCED_MOTION).matches) return
    el.dataset.armed = 'true'
    let frame = 0
    const update = () => {
      frame = 0
      const spans = el.querySelectorAll('.w')
      const rect = el.getBoundingClientRect()
      const height = window.innerHeight
      const progress = clamp((height * 0.82 - rect.top) / (height * 0.42 + rect.height * 0.7), 0, 1)
      const lit = Math.round(progress * spans.length)
      spans.forEach((span, index) => span.classList.toggle('on', index < lit))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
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
