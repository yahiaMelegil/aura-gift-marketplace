import { useDocumentTitle } from '../app/useDocumentTitle'
import { CatalogGrid } from '../components/catalog/CatalogGrid'
import { CatalogHero } from '../components/catalog/CatalogHero'
import { useOccasions } from '../hooks/useOccasions'
import { useProducts } from '../hooks/useProducts'
import { useI18n } from '../i18n/context'

export function CatalogPage() {
  const { t } = useI18n()
  const products = useProducts()
  const occasions = useOccasions()
  useDocumentTitle(`${t.catalog.title} | ${t.brand}`)

  return (
    <>
      <CatalogHero />
      <CatalogGrid products={products} occasions={occasions} />
    </>
  )
}
