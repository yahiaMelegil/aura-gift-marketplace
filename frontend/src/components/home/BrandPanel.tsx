import { useRef } from 'react'
import { Link } from 'react-router'
import type { Section } from '../../content/pageContent'
import { usePageHidden } from '../../hooks/usePageContent'
import { useInView } from '../../hooks/useInView'
import { useI18n } from '../../i18n/context'
import { SectionHeading } from '../brand/SectionHeading'
import { Magnetic } from '../motion/Magnetic'
import { Reveal } from '../motion/Reveal'
import { Spotlight } from '../motion/Spotlight'

export function BrandPanel({ section }: { section: Section }) {
  const { lang } = useI18n()
  const contactHidden = usePageHidden('contact')
  const cta = !contactHidden && section.cta?.[lang]
  const root = useRef<HTMLElement>(null)
  useInView(root)

  return (
    <section ref={root} className="mx-auto max-w-7xl px-5 pb-16 md:px-10 md:pb-24">
      <Reveal variant="zoom">
        <Spotlight className="on-dark shadow-luxe-lg relative overflow-hidden rounded-[0.35rem] bg-[hsl(var(--sidebar))] px-8 py-16 text-sidebar-foreground md:px-16 md:py-24">
          <div
            className="spin-slower pointer-events-none absolute -end-24 -top-24 h-80 w-80 rounded-full border border-dashed border-secondary/40"
            aria-hidden="true"
          />
          <div
            className="spin-slower-rev pointer-events-none absolute -end-10 -top-10 h-48 w-48 rounded-full border border-secondary/25"
            aria-hidden="true"
          />
          <SectionHeading
            dark
            className="relative"
            eyebrow={section.eyebrow?.[lang]}
            title={section.title?.[lang]}
          />
          {section.body && (
            <p className="relative mt-6 max-w-lg leading-relaxed text-sidebar-foreground/80">
              {section.body[lang]}
            </p>
          )}
          {cta && (
            <Magnetic className="relative mt-10">
              <Link to={`/${lang}/contact`} className="btn btn-gold">
                {cta}
              </Link>
            </Magnetic>
          )}
        </Spotlight>
      </Reveal>
    </section>
  )
}
