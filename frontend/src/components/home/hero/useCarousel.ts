import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { clamp } from '../../../lib/clamp'

/** Spring: stiffness 110 and critical damping (2·√k), so it settles without bouncing. */
export const SPRING_K = 110
export const SPRING_C = 2 * Math.sqrt(SPRING_K)
/** One unit of `pos` moves the scenes by this share of the stage width. */
export const TRAVEL = 0.7
/** A drag beyond this share of the stage width always goes on to the next scene. */
export const FLICK = 0.08
const DRAG_START_PX = 6
const REST_POS = 0.0005
const REST_VEL = 0.002
const INTERACTIVE = 'a, button, input, select, textarea, label, summary'

const mod = (value: number, size: number) => ((value % size) + size) % size

/**
 * The shortest signed distance around a ring of `size` scenes, in (-size/2, size/2]: from the last
 * scene to the first is one step forward, not a trip back through every scene.
 */
export const ringDistance = (delta: number, size: number) => size / 2 - mod(size / 2 - delta, size)

/** Moves a spring one step: semi-implicit Euler in small slices, so a slow frame cannot blow up. */
export function stepSpring(pos: number, vel: number, target: number, seconds: number) {
  let left = Math.min(seconds, 1 / 20)
  while (left > 0) {
    const dt = Math.min(left, 1 / 240)
    vel += (-SPRING_K * (pos - target) - SPRING_C * vel) * dt
    pos += vel * dt
    left -= dt
  }
  return { pos, vel }
}

/**
 * Where a drag ends: the nearest scene, or the next one in the drag direction when the pointer
 * moved more than FLICK of the stage width. `pos` is already clamped to 0..count-1.
 */
export function settleIndex(
  startPos: number,
  pos: number,
  dx: number,
  width: number,
  count: number,
) {
  const last = count - 1
  if (width > 0 && Math.abs(dx) > width * FLICK) {
    const from = Math.round(startPos)
    return clamp(from + Math.sign(pos - startPos), 0, last)
  }
  return clamp(Math.round(pos), 0, last)
}

type Options = {
  /** The element that listens for drags (the hero stage). */
  host: RefObject<HTMLElement | null>
  /** The scene the carousel should rest on. */
  index: number
  count: number
  /** Names the scenes in their order. A new order is not a move: the scene in front stays put. */
  ring: string
  reduced: boolean
  /** Width of the stage in px. */
  getWidth: () => number
  /** Writes the scenes for this position. Called every frame while moving: no React state. */
  apply: (pos: number, moving: boolean) => void
  /** A drag ended on this scene. */
  onSettle: (index: number) => void
}

/**
 * One continuous position `pos` (0..count-1) drives the whole carousel. A spring pulls it to the
 * chosen scene; dragging with a mouse, finger or pen moves it directly and snaps on release.
 * The loop writes straight to the elements (via `apply`), never to React state, and stops at rest.
 */
export function useCarousel(options: Options) {
  const { host, index, count, reduced, ring } = options
  const latest = useRef(options)
  useLayoutEffect(() => {
    latest.current = options
  })
  const pos = useRef(index)
  const vel = useRef(0)
  const target = useRef(index)
  const frame = useRef(0)
  const last = useRef(0)
  const dragging = useRef(false)

  const stop = () => {
    if (frame.current) cancelAnimationFrame(frame.current)
    frame.current = 0
  }

  const tick = (now: number) => {
    const seconds = last.current ? (now - last.current) / 1000 : 1 / 60
    last.current = now
    const next = stepSpring(pos.current, vel.current, target.current, seconds)
    pos.current = next.pos
    vel.current = next.vel
    const resting =
      Math.abs(pos.current - target.current) < REST_POS && Math.abs(vel.current) < REST_VEL
    if (resting) {
      // The ring has no ends: rest on the scene's own number, which looks exactly the same.
      pos.current = mod(target.current, latest.current.count)
      target.current = pos.current
      vel.current = 0
      frame.current = 0
      latest.current.apply(pos.current, false)
      return
    }
    latest.current.apply(pos.current, true)
    frame.current = requestAnimationFrame(tick)
  }

  const run = () => {
    if (frame.current) return
    last.current = 0
    frame.current = requestAnimationFrame(tick)
  }

  const drawn = useRef(ring)
  useLayoutEffect(() => {
    if (drawn.current === ring) return
    drawn.current = ring
    stop()
    pos.current = index
    target.current = index
    vel.current = 0
    latest.current.apply(index, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ring])

  // A new target only changes the goal: the position and its speed carry on, so nothing jumps.
  useLayoutEffect(() => {
    if (dragging.current) return
    const delta = ringDistance(index - pos.current, latest.current.count)
    target.current = pos.current + delta
    if (reduced) {
      stop()
      pos.current = index
      target.current = index
      vel.current = 0
      latest.current.apply(index, false)
    } else if (delta !== 0 || vel.current !== 0) run()
    else latest.current.apply(index, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, reduced])

  useEffect(() => stop, [])

  // Dragging: pointer events (mouse, touch, pen). Vertical page scrolling stays native (pan-y).
  useEffect(() => {
    const element = host.current
    if (!element || reduced) return
    let start: { id: number; x: number; pos: number; active: boolean } | null = null

    const direction = () => (document.documentElement.dir === 'rtl' ? -1 : 1)

    const onDown = (event: PointerEvent) => {
      if (event.button !== 0 || (event.target as Element).closest(INTERACTIVE)) return
      start = { id: event.pointerId, x: event.clientX, pos: pos.current, active: false }
    }
    const onMove = (event: PointerEvent) => {
      if (!start || event.pointerId !== start.id) return
      const dx = event.clientX - start.x
      if (!start.active) {
        if (Math.abs(dx) < DRAG_START_PX) return
        start.active = true
        dragging.current = true
        stop()
        vel.current = 0
        element.setPointerCapture?.(event.pointerId)
        element.dataset.dragging = 'true'
      }
      const width = latest.current.getWidth()
      if (width <= 0) return
      pos.current = clamp(start.pos - (direction() * dx) / (width * TRAVEL), 0, count - 1)
      latest.current.apply(pos.current, true)
    }
    const onUp = (event: PointerEvent) => {
      if (!start || event.pointerId !== start.id) return
      const drag = start
      start = null
      if (!drag.active) return
      dragging.current = false
      delete element.dataset.dragging
      // The click that follows a drag belongs to the drag, not to whatever is under the pointer.
      const swallow = (click: Event) => click.stopPropagation()
      element.addEventListener('click', swallow, { capture: true, once: true })
      window.setTimeout(() => element.removeEventListener('click', swallow, true), 0)

      const dx = event.clientX - drag.x
      const settled =
        event.type === 'pointercancel'
          ? Math.round(pos.current)
          : settleIndex(drag.pos, pos.current, dx, latest.current.getWidth(), count)
      target.current = settled
      latest.current.onSettle(settled)
      run()
    }

    element.addEventListener('pointerdown', onDown)
    element.addEventListener('pointermove', onMove)
    element.addEventListener('pointerup', onUp)
    element.addEventListener('pointercancel', onUp)
    return () => {
      element.removeEventListener('pointerdown', onDown)
      element.removeEventListener('pointermove', onMove)
      element.removeEventListener('pointerup', onUp)
      element.removeEventListener('pointercancel', onUp)
      delete element.dataset.dragging
      dragging.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [host, count, reduced])

  return { pos, reapply: () => latest.current.apply(pos.current, frame.current !== 0) }
}
