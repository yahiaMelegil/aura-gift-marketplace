import { ArrowRight } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { useProducts } from '../../../hooks/useProducts'
import { useI18n } from '../../../i18n/context'
import { delay } from '../../../lib/delay'

/** The smallest copy of a catalog picture: 116x80 WebP, twice the size it is shown at. */
const thumb = (image: string) =>
  `/images/thumbs/${image
    .split('/')
    .pop()!
    .replace(/\.[a-z]+$/, '')}-116.webp`

/**
 * The quiet second action of the hero: a pill with a small pile of the first three boxes. The pile
 * fans out like playing cards on hover and focus (always in the DOM, only transforms change); the
 * direction follows the reading direction through `--d`. The thumbnails are decoration.
 */
export function BrowseLink({ delayMs }: { delayMs: number }) {
  const { lang, t } = useI18n()
  const boxes = useProducts().slice(0, 3)
  // The link's own --d is the entrance delay; the fan has its own copy on the parts that move.
  const turn = { '--d': lang === 'ar' ? -1 : 1 } as CSSProperties

  return (
    <Link to={`/${lang}/gift-boxes`} className="hero-browse hero-enter" style={delay(delayMs)}>
      <span className="hero-pile" aria-hidden="true" style={turn}>
        {boxes.map((box, index) => (
          <img
            key={box.id}
            className="hero-pile-box"
            data-index={index}
            src={box.photos?.thumb ?? (box.image ? thumb(box.image) : undefined)}
            alt=""
            aria-hidden="true"
            width={116}
            height={80}
            decoding="async"
          />
        ))}
      </span>
      <span className="hero-browse-text">{t.hero.browse}</span>
      <ArrowRight
        className="hero-browse-arrow h-4 w-4 rtl:-scale-x-100"
        style={turn}
        aria-hidden="true"
      />
    </Link>
  )
}
