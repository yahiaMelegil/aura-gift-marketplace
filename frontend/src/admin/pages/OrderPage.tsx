import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { allOccasions, allProducts, reorderRecords, type Entity } from '../api/catalog'
import { ApiError } from '../api/client'
import type { Bilingual } from '../api/types'
import { LoadError } from '../components/PageStates'
import { SortableList } from '../components/SortableList'
import { useToast } from '../components/toastContext'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'

interface Row {
  id: number
  name: Bilingual
}

/** The whole list of one kind, to drag into order. */
export function OrderPage({ entity }: { entity: Entity }) {
  const words = t[entity]
  useAdminTitle(words.order)
  const client = useQueryClient()
  const toast = useToast()
  const key = ['admin', entity, 'all']
  const { data, error, isPending, refetch } = useQuery({
    queryKey: key,
    queryFn: ({ signal }): Promise<Row[]> =>
      entity === 'occasions' ? allOccasions(signal) : allProducts(signal),
  })

  // The new order shows at once and goes back if the server refuses it.
  const reorder = useMutation({
    mutationFn: (rows: Row[]) =>
      reorderRecords(
        entity,
        rows.map((row) => row.id),
      ),
    onMutate: async (rows) => {
      await client.cancelQueries({ queryKey: key })
      const before = client.getQueryData<Row[]>(key)
      client.setQueryData(key, rows)
      return { before }
    },
    onSuccess: () => toast.success(t.records.ordered),
    onError: (failure, _rows, context) => {
      client.setQueryData(key, context?.before)
      toast.error(failure instanceof ApiError ? failure.message : t.errors.server)
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['admin', entity] }),
  })

  return (
    <>
      <Link to={`/admin/${entity}`} className="admin-btn admin-btn-quiet mb-4">
        <ArrowRight aria-hidden className="size-4" />
        {words.back}
      </Link>
      <h1 className="font-serif text-3xl font-bold">{words.order}</h1>
      <p className="mt-1 mb-6 text-muted-foreground">{t.records.orderIntro}</p>

      {isPending && <p role="status">{t.loading}</p>}
      {error && !data && <LoadError error={error} onRetry={() => void refetch()} />}
      {data?.length === 0 && <p className="text-muted-foreground">{t.records.orderEmpty}</p>}
      {data && data.length > 0 && (
        <div className="max-w-2xl">
          <SortableList
            label={words.order}
            items={data}
            getKey={(row) => row.id}
            getName={(row) => row.name.ar}
            disabled={reorder.isPending}
            onReorder={(rows) => reorder.mutate(rows)}
          >
            {(row) => (
              <div className="py-1">
                <p className="font-medium">{row.name.ar}</p>
                <p className="text-right text-xs text-muted-foreground" dir="ltr" lang="en">
                  {row.name.en}
                </p>
              </div>
            )}
          </SortableList>
        </div>
      )}
    </>
  )
}
