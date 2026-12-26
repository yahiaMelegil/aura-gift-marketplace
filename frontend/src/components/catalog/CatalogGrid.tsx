import { useSearchParams } from 'react-router'
import type { Occasion, Product } from '../../data/catalog'
import { useI18n } from '../../i18n/context'
import { formatNumber } from '../../lib/format'
import { OccasionChip } from './OccasionChip'
import { GiftBoxCard } from './GiftBoxCard'

/**
 * Occasion filter and grid. One choice at a time, so the filters are toggle buttons (aria-pressed),
 * not tabs. The choice lives in the address (`?occasion=`), the filters are the occasions with at least one
 * box, and the counts come from the data. The order of the boxes stays the store's order.
 */
export function CatalogGrid({
  products,
  occasions,
}: {
  products: Product[]
  occasions: Occasion[]
}) {
  const { lang, t } = useI18n()
  const [params, setParams] = useSearchParams()
  const asked = params.get('occasion')
  // An address naming no known occasion shows everything.
  const selected = occasions.some((occasion) => occasion.slug === asked) ? asked! : 'all'
  const boxesOf = (slug: string) => products.filter((product) => product.occasions.includes(slug))
  const visible = selected === 'all' ? products : boxesOf(selected)

  const setSelected = (slug: string) =>
    setParams(slug === 'all' ? {} : { occasion: slug }, {
      replace: true,
      preventScrollReset: true,
    })

  const filters = [
    { id: 'all', label: t.catalog.all, count: products.length },
    ...occasions
      .map(({ slug, name }) => ({ id: slug, label: name[lang], count: boxesOf(slug).length }))
      .filter((filter) => filter.count > 0),
  ]

  return (
    <div className="mx-auto max-w-7xl px-5 pt-6 pb-16 md:px-10 lg:pt-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
        <h2
          id="occasion-filter"
          className="font-display text-xl font-bold text-primary sm:text-2xl"
        >
          {t.catalog.filterHeading}
        </h2>
        <div
          role="group"
          aria-labelledby="occasion-filter"
          className="flex flex-wrap gap-2 sm:gap-3"
        >
          {filters.map((filter) => (
            <OccasionChip
              key={filter.id}
              pressed={filter.id === selected}
              onClick={() => setSelected(filter.id)}
              className="max-sm:grow"
            >
              <span>{filter.label}</span>{' '}
              <span className="tabular opacity-70">{formatNumber(filter.count, lang)}</span>
            </OccasionChip>
          ))}
        </div>
      </div>
      {visible.length > 0 ? (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:gap-6">
          {visible.map((product, index) => (
            <GiftBoxCard key={product.id} product={product} priority={index < 2} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <p className="text-muted-foreground">{t.catalog.empty}</p>
          <button type="button" className="btn btn-primary mt-5" onClick={() => setSelected('all')}>
            {t.catalog.reset}
          </button>
        </div>
      )}
    </div>
  )
}
