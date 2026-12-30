import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { allOccasions, createProduct, getProduct, saveProduct } from '../api/catalog'
import { ApiError } from '../api/client'
import type { MediaImage, Occasion, Product } from '../api/types'
import { ContentsFields } from '../components/ContentsFields'
import { Gallery } from '../components/Gallery'
import { OccasionChecks } from '../components/OccasionChecks'
import { LoadError } from '../components/PageStates'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { OCCASIONS_KEY, PRODUCTS_KEY } from '../resources/catalogKeys'
import {
  basicSections,
  newProduct,
  productInput,
  productSchema,
  productValues,
  stateSections,
} from '../resources/product'
import { NotFoundPage } from './NotFoundPage'

export function ProductPage() {
  const { id } = useParams()
  const product = useQuery({
    queryKey: [...PRODUCTS_KEY, 'one', id],
    queryFn: ({ signal }) => getProduct(id!, signal),
    enabled: !!id,
    refetchOnWindowFocus: false,
    // Never start the form from a remembered copy: a switch in the table may have changed the record.
    gcTime: 0,
  })
  // The checkboxes must all be there before the form is, or the checked ones would be lost.
  const occasions = useQuery({
    queryKey: [...OCCASIONS_KEY, 'all'],
    queryFn: ({ signal }) => allOccasions(signal),
  })

  if (id && product.error instanceof ApiError && product.error.status === 404) {
    return <NotFoundPage />
  }
  const failed = (id && !product.data && product.error) || (!occasions.data && occasions.error)
  if (failed) {
    return (
      <LoadError
        error={failed}
        onRetry={() => {
          if (id) void product.refetch()
          void occasions.refetch()
        }}
      />
    )
  }
  if ((id && !product.data) || !occasions.data) return <p role="status">{t.loading}</p>

  return <ProductForm key={id ?? 'new'} stored={product.data} occasions={occasions.data} />
}

function ProductForm({ stored, occasions }: { stored?: Product; occasions: Occasion[] }) {
  const title = stored?.name.ar ?? t.products.add
  useAdminTitle(title)
  const client = useQueryClient()
  const navigate = useNavigate()
  const seen = useRef(stored?.updated_at)
  const [created, setCreated] = useState<number | null>(null)

  // After the form is clean again, so leaving is not questioned.
  useEffect(() => {
    if (created !== null) void navigate(`/admin/products/${created}`, { replace: true })
  }, [created, navigate])

  const setPictures = (change: (current: MediaImage[]) => MediaImage[]) => {
    client.setQueryData<Product>([...PRODUCTS_KEY, 'one', String(stored!.id)], (current) =>
      current ? { ...current, media: { gallery: change(current.media.gallery) } } : current,
    )
    void client.invalidateQueries({ queryKey: PRODUCTS_KEY, refetchType: 'none' })
  }

  return (
    <>
      <Link to="/admin/products" className="admin-btn admin-btn-quiet mb-4">
        <ArrowRight aria-hidden className="size-4" />
        {t.products.back}
      </Link>
      <h1 className="mb-6 font-serif text-3xl font-bold">{title}</h1>

      <section className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="font-serif text-xl font-bold text-primary">{t.gallery.title}</h2>
        {stored ? (
          <>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">{t.gallery.hint}</p>
            <Gallery product={stored.id} pictures={stored.media.gallery} onChange={setPictures} />
          </>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">{t.gallery.afterSave}</p>
        )}
      </section>

      <ResourceForm
        schema={productSchema}
        defaultValues={stored ? productValues(stored) : newProduct}
        onSave={async (values) => {
          // updated_at goes back as it was read: the server answers 409 if someone saved in between.
          const saved = stored
            ? await saveProduct(stored.id, { ...productInput(values), updated_at: seen.current })
            : await createProduct(productInput(values))
          seen.current = saved.updated_at
          await client.invalidateQueries({ queryKey: PRODUCTS_KEY, refetchType: 'none' })
          client.setQueryData([...PRODUCTS_KEY, 'one', String(saved.id)], saved)
          if (!stored) setCreated(saved.id)
          return productValues(saved)
        }}
      >
        <div className="space-y-6">
          <ResourceFields sections={basicSections} existing={!!stored} />
          <OccasionChecks occasions={occasions} />
          <ContentsFields />
          <ResourceFields sections={stateSections(!!stored?.featured_position)} />
        </div>
      </ResourceForm>
    </>
  )
}
