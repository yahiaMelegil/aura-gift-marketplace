import { useDocumentTitle } from '../app/useDocumentTitle'
import { CatalogGrid } from '../components/catalog/CatalogGrid'
import { CatalogHero } from '../components/catalog/CatalogHero'
import { useAfterFirstRender } from '../hooks/useAfterFirstRender'
import { useOccasions } from '../hooks/useOccasions'
import { useProducts } from '../hooks/useProducts'
import { useI18n } from '../i18n/context'

export function CatalogPage() {
  const { t } = useI18n()
  const products = useProducts()
  const occasions = useOccasions()
  // The hero is drawn first, the cards in a render of their own.
  const ready = useAfterFirstRender()
  useDocumentTitle(`${t.catalog.title} | ${t.brand}`)

  return (
    <>
      <CatalogHero />
      {ready ? (
        <CatalogGrid products={products} occasions={occasions} />
      ) : (
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-5 py-16 md:px-10 lg:grid-cols-3 lg:gap-6">
          {[0, 1, 2].map((index) => (
            <div key={index} className="skeleton aspect-[4/3] rounded-sm" aria-hidden="true" />
          ))}
        </div>
      )}
    </>
  )
}
