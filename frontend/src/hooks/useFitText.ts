import { useLayoutEffect, useRef } from 'react'

const MIN_SCALE = 0.45
const STEP = 0.04

/**
 * Shrinks text inside a fixed box until it fits. The box sets `--fit` (1 down to 0.45) and the text
 * sizes multiply by it, so long names and a full 240 character message never overlap on the card.
 * It runs again when the fonts finish loading. Nothing to measure (no layout, as in tests) leaves 1.
 */
export function useFitText<T extends HTMLElement>(deps: readonly unknown[]) {
  const ref = useRef<T>(null)

  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const fit = () => {
      let scale = 1
      element.style.setProperty('--fit', '1')
      if (element.clientHeight === 0) return
      while (element.scrollHeight > element.clientHeight + 1 && scale > MIN_SCALE) {
        scale -= STEP
        element.style.setProperty('--fit', scale.toFixed(2))
      }
    }
    fit()
    let cancelled = false
    void document.fonts?.ready.then(() => !cancelled && fit())
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => fit())
    observer?.observe(element)
    return () => {
      cancelled = true
      observer?.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return ref
}
