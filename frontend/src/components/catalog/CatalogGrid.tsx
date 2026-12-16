import { useState } from 'react'
import { categories, type Category, type Product } from '../../data/catalog'
import { useI18n } from '../../i18n/context'
import { cn } from '../../lib/cn'
import { formatNumber } from '../../lib/format'
import { ProductCard } from '../product/ProductCard'

/**
 * Category filter and grid. The filters are toggle buttons (aria-pressed), not tabs:
 * nothing here behaves like a tab panel.
 */
export function CatalogGrid({ products }: { products: Product[] }) {
  const { lang, t } = useI18n()
  const [selected, setSelected] = useState<Category | 'all'>('all')
  const visible = (product: Product) => selected === 'all' || product.category === selected

  const filters = [
    { id: 'all' as const, label: t.catalog.all, count: products.length },
    ...categories.map(({ id, label }) => ({
      id,
      label: label[lang],
      count: products.filter((product) => product.category === id).length,
    })),
  ]

  return (
    <>
      <div
        role="group"
        aria-label={t.catalog.title}
        className="sticky top-16 z-10 -mx-5 flex gap-2 overflow-x-auto border-b border-border/60 bg-background/90 px-5 py-4 backdrop-blur-md [scrollbar-width:none] md:mx-0 md:px-0"
      >
        {filters.map((filter) => (
          <button
            key={filter.id}
            type="button"
            aria-pressed={filter.id === selected}
            onClick={() => setSelected(filter.id)}
            className={cn(
              'relative shrink-0 rounded-full border px-5 py-2.5 text-sm transition-all duration-500 ease-[var(--ease-luxe)] active:scale-95',
              filter.id === selected
                ? 'shadow-luxe-sm border-primary bg-primary text-primary-foreground'
                : 'border-border text-foreground/75 hover:border-primary/50 hover:text-primary',
            )}
          >
            {filter.label}{' '}
            <span className="tabular opacity-60">{formatNumber(filter.count, lang)}</span>
          </button>
        ))}
      </div>
      <div className="mt-10 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product, index) => (
          // Toggling `hidden` replays the entrance each time a card reappears.
          <div
            key={product.id}
            hidden={!visible(product)}
            className="filter-item"
            style={{ animationDelay: `${(index % 3) * 90}ms` }}
          >
            <ProductCard product={product} />
          </div>
        ))}
      </div>
      {!products.some(visible) && (
        <p className="py-24 text-center text-muted-foreground">{t.catalog.empty}</p>
      )}
    </>
  )
}
