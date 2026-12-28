import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import type { Section } from '../../../content/pageContent'
import type { HeroOccasion } from '../../../data/heroOccasions'
import { FINE_POINTER, REDUCED_MOTION, useMediaQuery } from '../../../hooks/useMediaQuery'
import { useI18n } from '../../../i18n/context'
import { delay } from '../../../lib/delay'
import { heroImage } from '../../../lib/heroImages'
import { useHomeContent } from '../../../hooks/usePageContent'
import { BrowseLink } from './BrowseLink'
import { HeroScene } from './HeroScene'
import { HeroSides } from './HeroSides'
import { OccasionPicker } from './OccasionPicker'
import { useHeroAutoplay } from './useHeroAutoplay'
import { useHeroScene } from './useHeroScene'
import { tintStyle } from './tint'

/**
 * Home hero: a carousel of gift scenes, one per occasion. The endless motion (float, sheen) is
 * paused whenever the hero is off screen or the tab is hidden.
 */
export function Hero({ section: content }: { section: Section }) {
  const { lang, t } = useI18n()
  const { scenes } = useHomeContent()
  const order = scenes.map((each) => each.slug)
  const artOf = (occasion: HeroOccasion) =>
    heroImage(occasion, scenes.find((each) => each.slug === occasion)?.art)
  const scene = useHeroScene(order[0], artOf)
  const title = content.title?.[lang]
  const body = content.body?.[lang]
  const reduced = useMediaQuery(REDUCED_MOTION)
  const finePointer = useMediaQuery(FINE_POINTER)
  const section = useRef<HTMLElement>(null)
  // Off screen, nothing switches or floats.
  const [inView, setInView] = useState(true)
  useHeroAutoplay({
    host: section,
    order,
    selected: scene.selected,
    select: scene.select,
    allowed: scene.ready && !reduced && inView,
  })

  useEffect(() => {
    const el = section.current
    if (!el) return
    let visible = true
    const update = () => {
      el.dataset.live = String(visible && !document.hidden)
    }
    const observer =
      'IntersectionObserver' in window
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting
            setInView(visible)
            update()
          })
        : null
    observer?.observe(el)
    document.addEventListener('visibilitychange', update)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  return (
    <section
      ref={section}
      className="hero-stage relative overflow-hidden"
      data-ready={scene.ready}
      data-live="true"
      data-draggable={!reduced}
      aria-labelledby={title ? 'hero-heading' : undefined}
      style={{ '--wait': `${Math.round(scene.wait)}ms` } as CSSProperties}
    >
      <div className="hero-bg pointer-events-none absolute inset-0" aria-hidden="true">
        {scenes.map((each) => (
          <span
            key={each.slug}
            className="hero-tint"
            data-occasion={each.slug}
            style={tintStyle(each.tint)}
          />
        ))}
      </div>
      <div className="hero-frame">
        <div className="hero-head">
          {title && (
            <h1 id="hero-heading" className="font-display hero-title text-primary">
              <span className="mask-line">
                <span style={delay(150)}>{title}</span>
              </span>
            </h1>
          )}
          {body && (
            <p className="hero-fade hero-lead text-foreground/80" style={delay(450)}>
              {body}
            </p>
          )}
        </div>

        <HeroScene
          scenes={scenes}
          scene={scene}
          stage={section}
          tiltable={finePointer && !reduced}
          reduced={reduced}
        />

        <OccasionPicker
          scenes={scenes}
          selected={scene.selected}
          onSelect={scene.select}
          onIntent={scene.prefetch}
        />

        <div className="hero-actions">
          <Link
            to={`/${lang}/build-your-box`}
            className="btn btn-primary hero-cta hero-enter"
            style={delay(1400)}
          >
            {t.hero.build}
            <ArrowRight className="hero-arrow h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
          <BrowseLink delayMs={1500} />
        </div>

        <HeroSides items={content.items} />
      </div>
    </section>
  )
}
