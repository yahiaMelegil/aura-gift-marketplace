import type { CSSProperties } from 'react'
import type { Item } from '../../../content/pageContent'
import { useI18n } from '../../../i18n/context'
import { delay } from '../../../lib/delay'

/** The small curve that joins a caption to its picture. It is drawn once when the hero enters. */
function Curve({ side }: { side: 'curate' | 'message' }) {
  const curate = side === 'curate'
  return (
    <svg
      className="hero-curve"
      viewBox={curate ? '-4 0 24 56' : '-24 -4 28 58'}
      aria-hidden="true"
      focusable="false"
    >
      <path pathLength={1} d={curate ? 'M 2 2 C -2 18 4 38 16 52' : 'M 0 0 C 2 14 -6 32 -17 49'} />
      <circle cx={curate ? 16 : -17} cy={curate ? 52 : 49} r="2.6" />
    </svg>
  )
}

/**
 * The two small scenes beside the gift: they say what the visitor does next (pick, then write).
 * The pictures are decoration; the captions are the real text. No buttons and no links.
 */
export function HeroSides({ items }: { items: Item[] }) {
  const { lang } = useI18n()
  const sides = [
    {
      id: 'curate',
      src: '/images/hero/aura-side-curate.webp',
      width: 640,
      height: 640,
      style: { '--sx-stage': '-28px' },
      ms: 750,
    },
    {
      id: 'message',
      src: '/images/hero/aura-side-message.webp',
      width: 640,
      height: 459,
      style: { '--sx-stage': '28px' },
      ms: 900,
    },
  ] as const

  return (
    <div className="hero-sides">
      {sides.map(({ src, width, height, ...side }, index) => {
        const text = items[index]?.text?.[lang]
        const uploaded = items[index]?.image
        const art = uploaded ?? { url: src, width, height }
        return (
          <figure
            key={side.id}
            className={`hero-side hero-side-${side.id} hero-enter hero-side-enter`}
            style={{ ...side.style, ...delay(side.ms) } as CSSProperties}
          >
            <div className="hero-side-art">
              <img
                src={art.url}
                alt=""
                aria-hidden="true"
                width={art.width}
                height={art.height}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </div>
            {text && (
              <>
                <figcaption className="hero-side-caption">{text}</figcaption>
                <Curve side={side.id} />
              </>
            )}
          </figure>
        )
      })}
    </div>
  )
}
