import { useRef } from 'react'
import { useInView } from '../../hooks/useInView'

/** Decorative band of promises; the track is repeated so the loop has no gap. */
export function Marquee({ items }: { items: string[] }) {
  const track = [...items, ...items, ...items, ...items]
  const root = useRef<HTMLDivElement>(null)
  useInView(root)

  return (
    <div
      ref={root}
      className="on-dark overflow-hidden border-y border-border bg-primary py-5 text-primary-foreground"
      aria-hidden="true"
    >
      <div className="marquee">
        <div className="animate-marquee flex w-max gap-12 whitespace-nowrap">
          {track.map((item, index) => (
            <span key={index} className="flex items-center gap-12 text-sm tracking-wide">
              {item}
              <span className="h-1.5 w-1.5 rotate-45 bg-secondary" />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
