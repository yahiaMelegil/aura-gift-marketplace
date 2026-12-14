import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { useProducts } from '../../hooks/useProducts'
import { useI18n } from '../../i18n/context'
import { Reveal } from '../motion/Reveal'
import { ProductCard } from '../product/ProductCard'

/** The staggered placement of the four featured cards. */
const PLACEMENT = [
  'lg:col-span-5 lg:row-span-2',
  'lg:col-span-4 lg:mt-24',
  'lg:col-span-3',
  'lg:col-span-3 lg:col-start-10',
]

export function FeaturedBoxes() {
  const { lang, t } = useI18n()
  const { data, isError } = useProducts()

  return (
    <section className="bg-muted/60 py-24 md:py-36">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow eyebrow-line">{t.home.featuredEyebrow}</p>
            <h2 className="font-display mt-5 text-4xl md:text-6xl">{t.home.featuredTitle}</h2>
          </div>
          <Link to={`/${lang}/gift-boxes`} className="link-line text-primary">
            {t.home.viewAll}
            <ArrowUpRight className="arrow h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </Reveal>
        {isError && (
          <p role="alert" className="mt-10 text-destructive">
            {t.catalog.loadFailed}
          </p>
        )}
        <div className="mt-20 grid gap-x-8 gap-y-20 sm:grid-cols-2 lg:grid-cols-12">
          {PLACEMENT.map((placement, index) => {
            const product = data?.[index]
            if (!product) {
              return isError ? null : (
                <div
                  key={index}
                  className={`skeleton aspect-[4/5] rounded-sm ${placement}`}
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
      </div>
    </section>
  )
}
