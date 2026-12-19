import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { onFrame } from '../../lib/frame'

/** Thin champagne progress line at the very top of the viewport. */
export function ScrollProgress() {
  const ref = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()

  useEffect(
    () =>
      onFrame(
        () => {
          const max = document.documentElement.scrollHeight - window.innerHeight
          return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
        },
        (progress) => {
          if (ref.current) ref.current.style.transform = `scaleX(${progress.toFixed(4)})`
        },
      ),
    [pathname],
  )

  return <div ref={ref} className="scroll-progress" aria-hidden="true" />
}
