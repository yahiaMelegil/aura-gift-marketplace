import { useEffect, useRef, useState } from 'react'
import { REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { clamp } from '../../lib/clamp'
import { onFrame } from '../../lib/frame'
import { ribbonPath } from './ribbonPath'

type Geometry = { width: number; height: number; d: string }

/**
 * A gold ribbon drawn down the page as you scroll. Decorative, wide screens only.
 * Must be the first child of a `relative isolate` wrapper.
 */
export function PageRibbon() {
  const wrap = useRef<HTMLDivElement>(null)
  const path = useRef<SVGPathElement>(null)
  const [geometry, setGeometry] = useState<Geometry | null>(null)

  useEffect(() => {
    const parent = wrap.current?.parentElement
    if (!parent || !('ResizeObserver' in window)) return
    if (window.matchMedia(REDUCED_MOTION).matches) return
    const build = () => {
      const width = parent.clientWidth
      const height = parent.clientHeight
      if (width < 900 || height < 1200) return setGeometry(null)
      setGeometry({ width, height, d: ribbonPath(width, height, window.innerHeight * 0.9) })
    }
    const observer = new ResizeObserver(build)
    observer.observe(parent)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const parent = wrap.current?.parentElement
    const el = path.current
    if (!geometry || !parent || !el) return
    const length = el.getTotalLength()
    el.style.strokeDasharray = `${length}`
    return onFrame(
      () => {
        const start = window.innerHeight * 0.9
        const pen = -parent.getBoundingClientRect().top + window.innerHeight * 0.72
        return clamp((pen - start) / (geometry.height - start), 0, 1)
      },
      (drawn) => {
        el.style.strokeDashoffset = `${(length * (1 - drawn)).toFixed(1)}`
      },
    )
  }, [geometry])

  return (
    <div
      ref={wrap}
      className="page-ribbon pointer-events-none absolute inset-0 -z-10 hidden md:block"
      aria-hidden="true"
    >
      {geometry && (
        <svg
          width={geometry.width}
          height={geometry.height}
          viewBox={`0 0 ${geometry.width} ${geometry.height}`}
          className="absolute inset-0 overflow-visible"
        >
          <path d={geometry.d} className="ghost" />
          <path ref={path} d={geometry.d} />
        </svg>
      )}
    </div>
  )
}
