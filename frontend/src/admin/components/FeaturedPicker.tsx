import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { allProducts, saveFeatured } from '../api/catalog'
import { ApiError } from '../api/client'
import type { Product } from '../api/types'
import { t } from '../i18n'
import { PRODUCTS_KEY } from '../resources/catalogKeys'
import { useToast } from './toastContext'

const PLACES = [0, 1, 2]

const current = (products: Product[]) =>
  PLACES.map((place) => String(products.find((p) => p.featured_position === place + 1)?.id ?? ''))

/** The three boxes of the home page, chosen together. */
export function FeaturedPicker() {
  const { data } = useQuery({
    queryKey: [...PRODUCTS_KEY, 'all'],
    queryFn: ({ signal }) => allProducts(signal),
  })
  if (!data) return null
  // A new key after every change of the stored choice, so the fields show it.
  return <Picker key={current(data).join()} products={data} />
}

function Picker({ products }: { products: Product[] }) {
  const client = useQueryClient()
  const toast = useToast()
  const stored = current(products)
  const [chosen, setChosen] = useState(stored)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const complete = chosen.every(Boolean)
  const repeated = complete && new Set(chosen).size !== chosen.length
  const changed = chosen.join() !== stored.join()

  const save = async () => {
    setError(null)
    setSaving(true)
    try {
      await saveFeatured(chosen.map(Number))
      toast.success(t.featured.saved)
      await client.invalidateQueries({ queryKey: PRODUCTS_KEY })
    } catch (failure) {
      if (!(failure instanceof ApiError)) setError(t.errors.server)
      else setError(failure.errors.ids?.[0] ?? failure.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section
      aria-labelledby="featured-title"
      className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
    >
      <h2 id="featured-title" className="font-serif text-xl font-bold text-primary">
        {t.featured.title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.featured.intro}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {PLACES.map((place) => (
          <label key={place} className="text-sm font-semibold">
            {t.featured.place(place + 1)}
            <select
              className="field mt-1 font-normal"
              value={chosen[place]}
              onChange={(event) => {
                setError(null)
                setChosen(chosen.map((id, i) => (i === place ? event.target.value : id)))
              }}
            >
              <option value="" disabled>
                {t.featured.choose}
              </option>
              {products
                .filter((product) => product.is_visible)
                .map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name.ar}
                  </option>
                ))}
            </select>
          </label>
        ))}
      </div>
      {(repeated || error) && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {repeated ? t.featured.distinct : error}
        </p>
      )}
      <button
        type="button"
        className="admin-btn admin-btn-primary mt-4"
        disabled={!changed || !complete || repeated || saving}
        onClick={() => void save()}
      >
        {saving ? t.form.saving : t.featured.save}
      </button>
    </section>
  )
}
