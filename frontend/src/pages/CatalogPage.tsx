import { useDocumentTitle } from '../app/useDocumentTitle'
import { PageIntro } from '../components/brand/PageIntro'
import { CatalogGrid } from '../components/catalog/CatalogGrid'
import { useProducts } from '../hooks/useProducts'
import { useI18n } from '../i18n/context'

export function CatalogPage() {
  const { t } = useI18n()
  const { data, isError } = useProducts()
  useDocumentTitle(`${t.catalog.title} | ${t.brand}`)

  return (
    <>
      <PageIntro eyebrow={t.catalog.eyebrow} title={t.catalog.title} lead={t.catalog.lead} />
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        {isError && (
          <p role="alert" className="py-24 text-center text-destructive">
            {t.catalog.loadFailed}
          </p>
        )}
        {data && <CatalogGrid products={data} />}
        {!data && !isError && (
          <div className="mt-10 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="skeleton aspect-[4/5] rounded-sm" aria-hidden="true" />
            ))}
          </div>
        )}
      </div>
    </>
  )
}
