import { useEffect, useRef } from 'react'
import { FINE_POINTER, REDUCED_MOTION, useMediaQuery } from '../../hooks/useMediaQuery'

const CLICKABLE =
  'a, button, [role="button"], input, select, textarea, label, summary, [data-cursor]'

/** A ring that trails the pointer. Only for a fine pointer and when motion is welcome. */
export function CustomCursor() {
  const finePointer = useMediaQuery(FINE_POINTER)
  const reducedMotion = useMediaQuery(REDUCED_MOTION)

  return finePointer && !reducedMotion ? <Ring /> : null
}

function Ring() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let x = 0
    let y = 0
    let targetX = -1
    let targetY = -1
    let frame = 0
    let scrollFrame = 0
    let seen = false

    const loop = () => {
      x += (targetX - x) * 0.22
      y += (targetY - y) * 0.22
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      const moving = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.4
      frame = moving ? requestAnimationFrame(loop) : 0
    }
    // Anything the browser shows a hand for counts, so custom controls are caught too.
    const sync = (target: Element | null) => {
      const clickable =
        !!target && (!!target.closest(CLICKABLE) || getComputedStyle(target).cursor === 'pointer')
      if (clickable) el.dataset.mode = 'link'
      else delete el.dataset.mode
    }
    const move = (event: PointerEvent) => {
      targetX = event.clientX
      targetY = event.clientY
      if (!seen) {
        seen = true
        x = targetX
        y = targetY
        el.dataset.on = 'true'
      }
      sync(event.target instanceof Element ? event.target : null)
      if (!frame) frame = requestAnimationFrame(loop)
    }
    // The page scrolls under a still pointer: re-test what is beneath it.
    const onScroll = () => {
      if (scrollFrame || targetX < 0) return
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0
        sync(document.elementFromPoint(targetX, targetY))
      })
    }
    const hide = () => {
      el.dataset.on = 'false'
      seen = false
    }
    const down = () => {
      el.dataset.down = 'true'
    }
    const up = () => {
      delete el.dataset.down
    }

    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    document.documentElement.addEventListener('pointerleave', hide)
    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(scrollFrame)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.documentElement.removeEventListener('pointerleave', hide)
    }
  }, [])

  return <div ref={ref} className="cursor" aria-hidden="true" />
}
