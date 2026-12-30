import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { ApiError, request } from '../api/client'
import { createArea, getArea, saveArea } from '../api/delivery'
import type { AdminSettings, DeliveryArea } from '../api/types'
import { LoadError } from '../components/PageStates'
import { useRefusal } from '../components/refusalContext'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { AREAS_KEY, areaSchema, areaSections, areaValues } from '../resources/deliveryArea'
import { NotFoundPage } from './NotFoundPage'

export function AreaPage() {
  const { id } = useParams()
  const area = useQuery({
    queryKey: [...AREAS_KEY, 'one', id],
    queryFn: ({ signal }) => getArea(id!, signal),
    enabled: !!id,
    refetchOnWindowFocus: false,
    // Never start the form from a remembered copy: a switch in the table may have changed the record.
    gcTime: 0,
  })
  // A new area starts with the fee set in the settings. Without an answer the field starts empty.
  const settings = useQuery({
    queryKey: ['admin', 'settings', 'default-fee'],
    queryFn: ({ signal }) => request<AdminSettings>('/admin/settings', { signal }),
    enabled: !id,
    gcTime: 0,
    retry: false,
  })

  if (id && area.error instanceof ApiError && area.error.status === 404) return <NotFoundPage />
  if (id && area.error && !area.data)
    return <LoadError error={area.error} onRetry={() => void area.refetch()} />
  if (id ? area.isPending : settings.isPending) return <p role="status">{t.loading}</p>
  return (
    <AreaForm
      key={id ?? 'new'}
      stored={area.data}
      defaultFee={settings.data?.default_delivery_fee_agorot}
    />
  )
}

function AreaForm({ stored, defaultFee }: { stored?: DeliveryArea; defaultFee?: number }) {
  const words = t['delivery-areas']
  const title = stored?.name.ar ?? words.add
  useAdminTitle(title)
  const client = useQueryClient()
  const navigate = useNavigate()
  const refuse = useRefusal()
  const seen = useRef(stored?.updated_at)
  const [created, setCreated] = useState<number | null>(null)

  // After the form is clean again, so leaving is not questioned.
  useEffect(() => {
    if (created !== null) void navigate(`/admin/delivery-areas/${created}`, { replace: true })
  }, [created, navigate])

  return (
    <>
      <Link to="/admin/delivery-areas" className="admin-btn admin-btn-quiet mb-4">
        <ArrowRight aria-hidden className="size-4" />
        {words.back}
      </Link>
      <h1 className="mb-6 font-serif text-3xl font-bold">{title}</h1>

      <ResourceForm
        schema={areaSchema}
        defaultValues={
          stored
            ? areaValues(stored)
            : { name: { ar: '', en: '' }, fee_agorot: defaultFee ?? Number.NaN, is_active: true }
        }
        onRefused={refuse}
        onSave={async (values) => {
          // updated_at goes back as it was read: the server answers 409 if someone saved in between.
          const saved = stored
            ? await saveArea(stored.id, { ...values, updated_at: seen.current })
            : await createArea(values)
          seen.current = saved.updated_at
          await client.invalidateQueries({ queryKey: AREAS_KEY, refetchType: 'none' })
          client.setQueryData([...AREAS_KEY, 'one', String(saved.id)], saved)
          if (!stored) setCreated(saved.id)
          return areaValues(saved)
        }}
      >
        <ResourceFields sections={areaSections} />
      </ResourceForm>
    </>
  )
}
