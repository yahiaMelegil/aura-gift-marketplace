import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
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

export function FeaturedBoxes() {
  const { lang, t } = useI18n()
  const { data, isError } = useProducts()

  return (
    <section className="border-y border-border/70 bg-muted/50 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <Reveal>
          <SectionHeading
            eyebrow={t.home.featuredEyebrow}
            title={t.home.featuredTitle}
            action={
              <Link
                to={`/${lang}/gift-boxes`}
                className="inline-flex min-h-11 items-center gap-3 border-b border-primary/60 font-medium text-primary transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                {t.home.viewAll}
                <ArrowRight className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
              </Link>
            }
          />
        </Reveal>
        {isError && (
          <p role="alert" className="mt-10 text-destructive">
            {t.catalog.loadFailed}
          </p>
        )}
        <div className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-12 lg:gap-y-20">
          {PLACEMENT.map((placement, index) => {
            const product = data?.[index]
            if (!product) {
              return isError ? null : (
                <div
                  key={index}
                  className={`skeleton aspect-[4/5] rounded-[0.35rem] ${placement}`}
                  aria-hidden="true"
                />
              )
            }
            return (
              <Reveal key={product.id} delay={(index % 2) * 120} className={placement}>
                <ProductCard product={product} />
              </Reveal>
            )
          })}
        </div>
        <Reveal className="mt-20 md:mt-28">
          <NoteTeaser />
        </Reveal>
      </div>
    </section>
  )
}
