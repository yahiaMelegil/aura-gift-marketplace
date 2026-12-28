import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import type { Section } from '../../content/pageContent'
import { useAfterFirstRender } from '../../hooks/useAfterFirstRender'
import { useProducts } from '../../hooks/useProducts'
import { useI18n } from '../../i18n/context'
import { SectionHeading } from '../brand/SectionHeading'
import { Reveal } from '../motion/Reveal'
import { NoteTeaser } from './NoteTeaser'
import { ProductCard } from '../product/ProductCard'

/** The staggered placement of the three featured cards (the original layout of the section). */
const PLACEMENT = [
  'lg:col-span-5',
  'lg:col-span-4 lg:mt-24',
  'sm:col-span-2 sm:mx-auto sm:w-full sm:max-w-sm lg:col-span-3 lg:max-w-none',
]

export function FeaturedBoxes({
  section,
  withNotes,
}: {
  section: Section
  /** The note cards follow this section, and share its band. */
  withNotes: boolean
}) {
  const { lang } = useI18n()
  const cta = section.cta?.[lang]
  // Below the fold: kept out of the first render, which draws the hero.
  const ready = useAfterFirstRender()
  const featured = useProducts()
    .filter((product) => product.featured !== null)
    .sort((a, b) => a.featured! - b.featured!)

  return (
    <section className="border-y border-border/70 bg-muted/50 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <Reveal>
          <SectionHeading
            eyebrow={section.eyebrow?.[lang]}
            title={section.title?.[lang]}
            action={
              cta && (
                <Link
                  to={`/${lang}/gift-boxes`}
                  className="inline-flex min-h-11 items-center gap-3 border-b border-primary/60 font-medium text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  {cta}
                  <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                </Link>
              )
            }
          />
        </Reveal>
        <div className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-12 lg:gap-y-20">
          {ready
            ? featured.slice(0, PLACEMENT.length).map((product, index) => (
                <Reveal key={product.id} delay={(index % 2) * 120} className={PLACEMENT[index]}>
                  <ProductCard product={product} />
                </Reveal>
              ))
            : PLACEMENT.map((placement) => (
                <div
                  key={placement}
                  className={`skeleton aspect-[4/5] rounded-[0.35rem] ${placement}`}
                  aria-hidden="true"
                />
              ))}
        </div>
        {withNotes && (
          <Reveal className="mt-20 md:mt-28">
            <NoteTeaser />
          </Reveal>
        )}
      </div>
    </section>
  )
}
