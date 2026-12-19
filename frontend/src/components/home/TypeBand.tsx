import { useRef } from 'react'
import { useInView } from '../../hooks/useInView'

/** Giant scrolling brand words; decorative, repeated so the loop has no gap. */
export function TypeBand() {
  const root = useRef<HTMLDivElement>(null)
  useInView(root)

  return (
    <div ref={root} className="bigword py-10 md:py-16" dir="ltr" aria-hidden="true">
      <div className="bw-track font-display">
        {[0, 1, 2, 3].map((copy) => (
          <div key={copy} className="flex">
            <span className="bw-text">AURA</span>
            <span className="bw-dot" />
            <span className="bw-text fill">GIFTS</span>
            <span className="bw-dot" />
          </div>
        ))}
      </div>
    </div>
  )
}
