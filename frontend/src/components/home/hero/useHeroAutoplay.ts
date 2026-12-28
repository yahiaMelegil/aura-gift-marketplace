import { useEffect, useState, type RefObject } from 'react'
import type { HeroOccasion } from '../../../data/heroOccasions'

/** Time each occasion stays, from the end of the previous move. */
export const AUTOPLAY_MS = 3000

/**
 * Moves the hero to the next occasion (in the reading direction, and round to the first after the
 * last) every AUTOPLAY_MS. It waits while the reader has focus inside, is
 * touching, or the tab is hidden; it never runs for reduced motion.
 * After any pause a whole new wait starts, so it never jumps right after an interaction.
 * Choosing an occasion changes `selected`, which also starts a new wait from that occasion.
 */
export function useHeroAutoplay({
  host,
  order,
  selected,
  select,
  allowed,
}: {
  order: HeroOccasion[]
  host: RefObject<HTMLElement | null>
  selected: HeroOccasion
  select: (occasion: HeroOccasion) => void
  /** False while the hero is not ready or motion is reduced. */
  allowed: boolean
}) {
  const [focus, setFocus] = useState(false)
  const [touch, setTouch] = useState(false)
  const [hidden, setHidden] = useState(() => document.hidden)
  /** Restarts the wait after each pause. */
  const [round, setRound] = useState(0)

  const paused = focus || touch || hidden
  const running = allowed && !paused

  useEffect(() => {
    const el = host.current
    if (!el) return
    const onDown = (event: PointerEvent) => event.pointerType !== 'mouse' && setTouch(true)
    const onUp = () => setTouch(false)
    const onFocusIn = () => setFocus(true)
    const onFocusOut = (event: FocusEvent) => {
      if (!el.contains(event.relatedTarget as Node | null)) setFocus(false)
    }
    const onVisibility = () => setHidden(document.hidden)
    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    el.addEventListener('focusin', onFocusIn)
    el.addEventListener('focusout', onFocusOut)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      el.removeEventListener('focusin', onFocusIn)
      el.removeEventListener('focusout', onFocusOut)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [host])

  // A pause that ends starts a new round (state adjusted while rendering, not in an effect).
  const [wasPaused, setWasPaused] = useState(paused)
  if (wasPaused !== paused) {
    setWasPaused(paused)
    if (!paused) setRound((n) => n + 1)
  }

  // A string, so that reading the content again does not restart the wait.
  const key = order.join(' ')
  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => {
      const slugs = key.split(' ') as HeroOccasion[]
      select(slugs[(slugs.indexOf(selected) + 1) % slugs.length])
    }, AUTOPLAY_MS)
    return () => window.clearTimeout(timer)
  }, [running, selected, select, round, key])
}
