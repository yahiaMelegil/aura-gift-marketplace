import { ArrowUpRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import type { Occasion } from '../../data/catalog'
import { FINE_POINTER, REDUCED_MOTION } from '../../hooks/useMediaQuery'
import { useOccasions } from '../../hooks/useOccasions'
import { useI18n } from '../../i18n/context'
import { clamp } from '../../lib/clamp'
import { formatNumber } from '../../lib/format'
import { Reveal } from '../motion/Reveal'

export function Occasions() {
  const { t } = useI18n()
  const { data } = useOccasions()

  return (
    <section className="mx-auto max-w-7xl px-5 py-12 md:px-10 md:py-24">
      <Reveal>
        <h2 className="font-display text-3xl md:text-5xl">{t.home.occasionsTitle}</h2>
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
      <ul ref={list} className="occ-list mt-12 divide-y divide-border border-y border-border">
        {rows.map((row, index) => (
          <Reveal as="li" key={row.name.en} delay={index * 70} variant="fade" className="occ-row">
            <Link
              to={`/${lang}/gift-boxes`}
              onPointerEnter={() => setActive(index)}
              onFocus={() => setActive(index)}
              className="row-sweep group -mx-4 flex items-center justify-between gap-3 px-4 md:gap-6 py-7 md:py-9"
            >
              <span className="flex min-w-0 items-baseline gap-4 md:gap-8">
                <span className="tabular w-8 text-sm text-muted-foreground">
                  {formatNumber(index + 1, lang, 2)}
                </span>
                <span className="occ-name font-display text-3xl min-[400px]:text-4xl group-hover:translate-x-3 group-hover:text-primary md:text-6xl rtl:group-hover:-translate-x-3">
                  {row.name[lang]}
                </span>
              </span>
              <span className="flex shrink-0 items-center gap-4 text-sm text-muted-foreground">
                {row.count !== undefined && (
                  <span className="tabular">{formatNumber(row.count, lang)}</span>
                )}
                <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border transition-all duration-500 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                  <ArrowUpRight className="h-5 w-5 rtl:-scale-x-100" aria-hidden="true" />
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
              <img
                src={row.image}
                alt=""
                width={480}
                height={600}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </span>
          ))}
        </div>
      </div>
    </>
  )
}
