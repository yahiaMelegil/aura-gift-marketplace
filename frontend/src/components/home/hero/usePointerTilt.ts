import { useEffect, type RefObject } from 'react'
import { clamp } from '../../../lib/clamp'

const MAX_DEGREES = 3.5
const MAX_SHADOW_SHIFT = 14

/**
 * Tilts the scene a few degrees towards the mouse and moves its shadow the other way, then settles
 * back when the mouse leaves. Only transform is written, once per frame. Mouse only: touch and pen
 * do nothing.
 */
export function usePointerTilt(
  host: RefObject<HTMLElement | null>,
  tilted: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  useEffect(() => {
    const area = host.current
    const element = tilted.current
    if (!enabled || !area || !element) return

    let targetX = 0
    let targetY = 0
    let x = 0
    let y = 0
    let frame = 0

    const paint = () => {
      frame = 0
      x += (targetX - x) * 0.12
      y += (targetY - y) * 0.12
      const settled = Math.abs(targetX - x) < 0.002 && Math.abs(targetY - y) < 0.002
      if (settled) {
        x = targetX
        y = targetY
      }
      element.style.transform =
        x === 0 && y === 0
          ? ''
          : `rotateX(${(-y * MAX_DEGREES).toFixed(3)}deg) rotateY(${(x * MAX_DEGREES).toFixed(3)}deg)`
      area.style.setProperty('--shadow-x', `${(-x * MAX_SHADOW_SHIFT).toFixed(2)}px`)
      if (!settled) frame = requestAnimationFrame(paint)
    }
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const box = area.getBoundingClientRect()
      targetX = clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1, 1)
      targetY = clamp(((event.clientY - box.top) / box.height) * 2 - 1, -1, 1)
      kick()
    }
    const onLeave = () => {
      targetX = 0
      targetY = 0
      kick()
    }

    area.addEventListener('pointermove', onMove)
    area.addEventListener('pointerleave', onLeave)
    return () => {
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerleave', onLeave)
      if (frame) cancelAnimationFrame(frame)
      element.style.transform = ''
    }
  }, [host, tilted, enabled])
}
