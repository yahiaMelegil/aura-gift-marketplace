import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from 'react'
import { REDUCED_MOTION } from '../../hooks/useMediaQuery'

type Props = {
  children: ReactNode
  className?: string
  /** Stagger delay in ms. */
  delay?: number
  variant?: 'up' | 'fade' | 'side' | 'zoom'
  as?: ElementType
}

/**
 * Reveals its children when they scroll into view, in both directions. What is already on screen
 * at mount stays visible; reduced-motion users always see everything.
 */
export function Reveal({ children, className, delay = 0, variant = 'up', as }: Props) {
  const Tag: ElementType = as ?? 'div'
  const ref = useRef<HTMLElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    if (window.matchMedia(REDUCED_MOTION).matches || !('IntersectionObserver' in window)) {
      el.dataset.reveal = 'shown'
      return
    }
    const onScreen = el.getBoundingClientRect().top < window.innerHeight * 0.9
    el.dataset.reveal = onScreen ? 'shown' : 'hidden'
    el.dataset.revealFrom = 'bottom'

    // Show on entry; hide again only once fully out of view, so it replays from that side.
    const show = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) el.dataset.reveal = 'shown'
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.04 },
    )
    const hide = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        if (entry.isIntersecting) return
        el.dataset.revealFrom = entry.boundingClientRect.top < 0 ? 'top' : 'bottom'
        el.dataset.reveal = 'hidden'
      },
      { threshold: 0 },
    )
    show.observe(el)
    hide.observe(el)
    return () => {
      show.disconnect()
      hide.disconnect()
    }
  }, [])

  return (
    <Tag
      ref={ref}
      data-reveal-variant={variant}
      className={className}
      style={delay ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </Tag>
  )
}
