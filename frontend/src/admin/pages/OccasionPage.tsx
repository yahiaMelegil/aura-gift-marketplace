import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { createOccasion, getOccasion, saveOccasion } from '../api/catalog'
import { ApiError } from '../api/client'
import type { Occasion } from '../api/types'
import { LoadError } from '../components/PageStates'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { OCCASIONS_KEY } from '../resources/catalogKeys'
import {
  newOccasion,
  occasionSchema,
  occasionSections,
  occasionValues,
} from '../resources/occasion'
import { NotFoundPage } from './NotFoundPage'

export function OccasionPage() {
  const { id } = useParams()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...OCCASIONS_KEY, 'one', id],
    queryFn: ({ signal }) => getOccasion(id!, signal),
    enabled: !!id,
    refetchOnWindowFocus: false,
    // Never start the form from a remembered copy: a switch in the table may have changed the record.
    gcTime: 0,
  })

  if (id && error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (id && error && !data) return <LoadError error={error} onRetry={() => void refetch()} />
  if (id && isPending) return <p role="status">{t.loading}</p>
  return <OccasionForm key={id ?? 'new'} stored={data} />
}

function OccasionForm({ stored }: { stored?: Occasion }) {
  const title = stored?.name.ar ?? t.occasions.add
  useAdminTitle(title)
  const client = useQueryClient()
  const navigate = useNavigate()
  const seen = useRef(stored?.updated_at)
  const [created, setCreated] = useState<number | null>(null)

  // After the form is clean again, so leaving is not questioned.
  useEffect(() => {
    if (created !== null) void navigate(`/admin/occasions/${created}`, { replace: true })
  }, [created, navigate])

  return (
    <>
      <Link to="/admin/occasions" className="admin-btn admin-btn-quiet mb-4">
        <ArrowRight aria-hidden className="size-4" />
        {t.occasions.back}
      </Link>
      <h1 className="mb-6 font-serif text-3xl font-bold">{title}</h1>

      <ResourceForm
        schema={occasionSchema}
        defaultValues={stored ? occasionValues(stored) : newOccasion}
        onSave={async (values) => {
          // updated_at goes back as it was read: the server answers 409 if someone saved in between.
          const saved = stored
            ? await saveOccasion(stored.id, { ...values, updated_at: seen.current })
            : await createOccasion(values)
          seen.current = saved.updated_at
          await client.invalidateQueries({ queryKey: OCCASIONS_KEY, refetchType: 'none' })
          client.setQueryData([...OCCASIONS_KEY, 'one', String(saved.id)], saved)
          if (!stored) setCreated(saved.id)
          return occasionValues(saved)
        }}
      >
        <ResourceFields sections={occasionSections} existing={!!stored} />
      </ResourceForm>
    </>
  )
}
