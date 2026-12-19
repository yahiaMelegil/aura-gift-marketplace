import { useEffect, useState, type RefObject } from 'react'

/**
 * Whether the element is on screen. It also sets `data-live` on it: the style sheet pauses every
 * animation under `data-live="false"`. Without IntersectionObserver everything counts as visible.
 */
export function useInView(ref: RefObject<Element | null>) {
  const [inView, setInView] = useState(true)

  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver((entries) => {
      const visible = entries[entries.length - 1].isIntersecting
      el.setAttribute('data-live', String(visible))
      setInView(visible)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])

  return inView
}
