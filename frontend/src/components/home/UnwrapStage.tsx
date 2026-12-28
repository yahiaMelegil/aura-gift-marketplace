import { useEffect, useRef, useState } from 'react'
import type { Section } from '../../content/pageContent'
import { useInView } from '../../hooks/useInView'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { SectionHeading } from '../brand/SectionHeading'
import { Reveal } from '../motion/Reveal'
import { BoxScene } from './BoxScene'

/** The three-step story, told by a box that is assembled as you scroll. */
export function UnwrapStage({ section }: { section: Section }) {
  const { lang } = useI18n()
  const [step, setStep] = useState(0)
  const root = useRef<HTMLElement>(null)
  useInView(root)
  const items = useRef<(HTMLLIElement | null)[]>([])

  // The step crossing the middle of the screen is the active one.
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setStep(Number((entry.target as HTMLElement).dataset.step))
        }
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    )
    items.current.forEach((item) => item && observer.observe(item))
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={root} className="mx-auto max-w-7xl px-5 py-16 md:px-10 md:py-24">
      <Reveal>
        <SectionHeading eyebrow={section.eyebrow?.[lang]} title={section.title?.[lang]} />
      </Reveal>
      <div className="mt-10 grid gap-x-20 md:mt-16 md:grid-cols-2">
        <div className="sticky top-16 z-10 -mx-5 bg-background/90 px-5 py-3 backdrop-blur-md md:top-24 md:order-2 md:mx-0 md:self-start md:bg-transparent md:p-0 md:backdrop-blur-none">
          <div className="mx-auto w-[min(100%,34vh)] md:w-full">
            <BoxScene step={step} />
          </div>
        </div>
        <div className="relative md:order-1">
          <div
            className="absolute inset-y-0 start-0 hidden w-px bg-border md:block"
            aria-hidden="true"
          />
          <ol>
            {section.items.map((item, index) => (
              <li
                key={index}
                ref={(element) => {
                  items.current[index] = element
                }}
                data-step={index}
                className={cn(
                  'unwrap-step flex min-h-[46vh] items-center md:min-h-[78vh] md:ps-14',
                  index === step && 'is-active',
                )}
              >
                <div>
                  <span
                    className="step-num font-display text-8xl leading-none md:text-9xl"
                    aria-hidden="true"
                  >
                    {formatNumber(index + 1, lang, 2)}
                  </span>
                  <h3 className="font-display mt-6 text-3xl font-bold text-primary md:text-4xl">
                    {item.title?.[lang]}
                  </h3>
                  <p className="mt-4 max-w-md text-lg leading-relaxed text-muted-foreground">
                    {item.text?.[lang]}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
