import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { HERO_OCCASIONS, heroCard, type HeroOccasion } from '../../../data/heroOccasions'
import { useI18n } from '../../../i18n/context'
import { delay } from '../../../lib/delay'
import { HERO_ART, HERO_SIZES, heroImage } from '../../../lib/heroImages'
import { ringDistance, TRAVEL, useCarousel } from './useCarousel'
import { usePointerTilt } from './usePointerTilt'
import type { HeroScene as Scene } from './useHeroScene'

/** What each scene does as a function of d = the ring distance from pos to the scene (0 = in front, ±1 = one scene away). */
const TURN_DEGREES = 7
const SIDE_SHIFT = 0.06
const SCALE_LOSS = 0.12
const FADE = 0.95
/** The card text slides inside the card by this share of its own width, for depth. */
const TEXT_PARALLAX = 0.28
const COUNT = HERO_OCCASIONS.length
const direction = () => (document.documentElement.dir === 'rtl' ? -1 : 1)

function Layer({
  occasion,
  current,
  first,
  load,
  register,
}: {
  occasion: HeroOccasion
  current: boolean
  first: boolean
  /** Whether to fetch the picture yet. */
  load: boolean
  register: (occasion: HeroOccasion, element: HTMLDivElement | null) => void
}) {
  const { t } = useI18n()
  const copy = t.hero.occasions[occasion]
  const card = heroCard[occasion]
  const art = heroImage(occasion)

  return (
    <div
      ref={(element) => register(occasion, element)}
      className="hero-layer"
      data-occasion={occasion}
      data-current={current}
      data-first={first || undefined}
      aria-hidden={!current || undefined}
      style={
        {
          '--x': `${card.x}%`,
          '--y': `${card.y}%`,
          '--r': `${card.rotate}deg`,
          '--art': load ? `url(${art.small})` : 'none',
        } as CSSProperties
      }
    >
      <img
        src={load ? art.full : undefined}
        srcSet={load ? art.srcSet : undefined}
        sizes={HERO_SIZES}
        width={HERO_ART.width}
        height={HERO_ART.height}
        alt={current ? copy.alt : ''}
        loading="eager"
        decoding="async"
        fetchPriority={first ? 'high' : undefined}
        draggable={false}
      />
      <span className="hero-sheen" aria-hidden="true" />
      {/* The alt text already says what the card reads, so this copy is hidden from screen readers. */}
      <p className="hero-msg font-display" aria-hidden="true">
        {copy.message}
      </p>
    </div>
  )
}

/**
 * The gift scene as a carousel. All three scenes are always mounted and every one is a function of
 * one continuous position (see useCarousel): nothing is added, removed or toggled when the
 * occasion changes. The background tints blend with the distance to each scene.
 */
export function HeroScene({
  scene,
  stage,
  tiltable,
  reduced,
}: {
  scene: Scene
  /** The element that listens for drags. */
  stage: React.RefObject<HTMLElement | null>
  tiltable: boolean
  reduced: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  const tilted = useRef<HTMLDivElement>(null)
  const layers = useRef(new Map<HeroOccasion, HTMLDivElement>())
  const tints = useRef<HTMLElement[]>([])
  const size = useRef({ stage: 0, scene: 0 })
  const moving = useRef(false)
  const [first] = useState(scene.selected)
  usePointerTilt(host, tilted, tiltable)

  const register = useCallback((occasion: HeroOccasion, element: HTMLDivElement | null) => {
    if (element) layers.current.set(occasion, element)
    else layers.current.delete(occasion)
  }, [])

  const measure = () => {
    const frame = stage.current?.querySelector<HTMLElement>('.hero-frame')
    size.current = { stage: frame?.offsetWidth ?? 0, scene: host.current?.offsetWidth ?? 0 }
  }

  const apply = (pos: number, active: boolean) => {
    const dir = direction()
    const width = size.current.stage
    if (moving.current !== active) {
      moving.current = active
      layers.current.forEach(
        (element) => (element.style.willChange = active ? 'transform, opacity' : ''),
      )
    }
    HERO_OCCASIONS.forEach((occasion, index) => {
      const element = layers.current.get(occasion)
      const d = ringDistance(index - pos, COUNT)
      const away = Math.abs(d)
      // One scene away is fully gone (the formula alone would leave a 5% ghost at rest).
      const opacity = away >= 1 ? 0 : Math.max(0, 1 - FADE * away)
      if (element) {
        const x = dir * d * (TRAVEL - SIDE_SHIFT) * width
        const scale = 1 - SCALE_LOSS * Math.min(away, 1.3)
        element.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0) rotate(${(dir * d * TURN_DEGREES).toFixed(3)}deg) scale(${scale.toFixed(4)})`
        element.style.opacity = opacity.toFixed(4)
        element.style.visibility = opacity === 0 ? 'hidden' : ''
        const text = element.querySelector<HTMLElement>('.hero-msg')
        if (text) text.style.translate = `${(dir * d * TEXT_PARALLAX * 100).toFixed(2)}% 0`
      }
      const tint = tints.current[index]
      if (tint) tint.style.opacity = String(Math.max(0, 1 - away))
    })
  }

  const index = HERO_OCCASIONS.indexOf(scene.stage)
  const { reapply } = useCarousel({
    host: stage,
    index,
    count: COUNT,
    reduced,
    getWidth: () => size.current.stage,
    apply,
    onSettle: (settled) => scene.select(HERO_OCCASIONS[settled]),
  })

  // The stage's tints live in the hero background; the section is only known once everything is attached.
  useEffect(() => {
    tints.current = [...(stage.current?.querySelectorAll<HTMLElement>('.hero-tint') ?? [])]
    measure()
    reapply()
    const frame = stage.current?.querySelector('.hero-frame')
    if (!frame || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      measure()
      reapply()
    })
    observer.observe(frame)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The picture that shows is part of the page; keep it right even if a scene is chosen by the language switch.
  useEffect(() => {
    reapply()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.ready])

  return (
    <div ref={host} className="hero-scene hero-scene-enter" style={delay(350)}>
      <span className="hero-shadow" aria-hidden="true" />
      <div className="hero-float">
        <div ref={tilted} className="hero-tilt">
          {HERO_OCCASIONS.map((occasion) => (
            <Layer
              key={occasion}
              occasion={occasion}
              current={scene.selected === occasion}
              first={first === occasion}
              load={first === occasion || scene.rest || scene.selected === occasion}
              register={register}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
