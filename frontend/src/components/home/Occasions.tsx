import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { Occasion } from '../../data/catalog'
import { FINE_POINTER, REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { useOccasions } from '../../hooks/useOccasions'
import { useI18n } from '../../i18n/context'
import { clamp } from '../../lib/clamp'
import { formatNumber } from '../../lib/format'
import { SectionHeading } from '../brand/SectionHeading'
import { Reveal } from '../motion/Reveal'

export function Occasions() {
  const { t } = useI18n()
  const { data } = useOccasions()

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
      <Reveal>
        <SectionHeading title={t.home.occasionsTitle} lead={t.home.occasionsLead} />
      </Reveal>
      {data && <OccasionList rows={data} />}
    </section>
  )
}

/** On a mouse, a small photograph follows the pointer. On touch it is a plain list. */
function OccasionList({ rows }: { rows: Occasion[] }) {
  const { lang } = useI18n()
  const [active, setActive] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  const preview = useRef<HTMLDivElement>(null)
  // The pictures are fetched when a mouse first reaches the list: a touch screen never shows them.
  const [reached, setReached] = useState(false)

  useEffect(() => {
    const ul = list.current
    const box = preview.current
    if (!ul || !box) return
    if (window.matchMedia(REDUCED_MOTION).matches || !window.matchMedia(FINE_POINTER).matches)
      return
    let x = 0
    let y = 0
    let targetX = 0
    let targetY = 0
    let rotation = 0
    let frame = 0
    let first = true
    const loop = () => {
      const dx = targetX - x
      x += dx * 0.14
      y += (targetY - y) * 0.14
      rotation += (clamp(dx * 0.1, -10, 10) - rotation) * 0.15
      box.style.transform = `translate3d(${(x + 40).toFixed(1)}px, ${(y - 150).toFixed(1)}px, 0) rotate(${rotation.toFixed(2)}deg)`
      frame = requestAnimationFrame(loop)
    }
    const move = (event: PointerEvent) => {
      targetX = event.clientX
      targetY = event.clientY
      if (first) {
        x = targetX
        y = targetY
        first = false
      }
    }
    const enter = () => {
      setReached(true)
      box.dataset.on = 'true'
      if (!frame) frame = requestAnimationFrame(loop)
    }
    const leave = () => {
      box.dataset.on = 'false'
      cancelAnimationFrame(frame)
      frame = 0
      first = true
    }
    ul.addEventListener('pointermove', move)
    ul.addEventListener('pointerenter', enter)
    ul.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      ul.removeEventListener('pointermove', move)
      ul.removeEventListener('pointerenter', enter)
      ul.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <>
      <ul ref={list} className="occ-list mt-10 divide-y divide-border border-y border-border">
        {rows.map((row, index) => (
          <Reveal as="li" key={row.name.en} delay={index * 70} variant="fade" className="occ-row">
            <Link
              to={`/${lang}/gift-boxes`}
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              className="occ-link row-sweep -mx-4 flex items-center justify-between gap-3 px-4 md:gap-6 py-6 md:py-8"
            >
              <span className="flex min-w-0 items-baseline gap-4 md:gap-8">
                <span className="occ-index tabular w-8 text-sm text-muted-foreground">
                  {formatNumber(index + 1, lang, 2)}
                </span>
                <span className="occ-name font-display text-3xl min-[400px]:text-4xl md:text-6xl">
                  {row.name[lang]}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-4 text-sm text-muted-foreground">
                {row.count !== undefined && (
                  <span className="tabular">{formatNumber(row.count, lang)}</span>
                )}
                <span className="occ-circle flex h-12 w-12 items-center justify-center rounded-full border border-border">
                  <ArrowUpRight className="occ-arrow h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
                </span>
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>
      <div ref={preview} className="occ-preview" data-on="false" aria-hidden="true">
        <div className="frame">
          {rows.map((row, index) => (
            <span key={row.name.en} className={index === active ? 'is-active' : undefined}>
              {reached && (
                <img
                  src={row.image}
                  alt=""
                  width={480}
                  height={600}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              )}
            </span>
          ))}
        </div>
      </div>
    </>
  )
}
