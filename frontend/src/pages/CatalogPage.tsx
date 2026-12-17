import { useDocumentTitle } from '../app/useDocumentTitle'
import { CatalogGrid } from '../components/catalog/CatalogGrid'
import { CatalogHero } from '../components/catalog/CatalogHero'
import { useProducts } from '../hooks/useProducts'
import { useI18n } from '../i18n/context'

export function CatalogPage() {
  const { t } = useI18n()
  const { data, isError } = useProducts()
  useDocumentTitle(`${t.catalog.title} | ${t.brand}`)

  return (
    <>
      <CatalogHero />
      {isError && (
        <p role="alert" className="py-24 text-center text-destructive">
          {t.catalog.loadFailed}
        </p>
      )}
      {data && <CatalogGrid products={data} />}
      {!data && !isError && (
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-5 py-16 md:px-10 lg:grid-cols-3 lg:gap-6">
          {[0, 1, 2].map((index) => (
            <div key={index} className="skeleton aspect-[4/3] rounded-sm" aria-hidden="true" />
          ))}
        </div>
      )}
    </>
  )
}
