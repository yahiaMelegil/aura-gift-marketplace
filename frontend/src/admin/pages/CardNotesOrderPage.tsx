import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { allOccasions } from '../api/catalog'
import { ApiError } from '../api/client'
import { allNotes, orderNotes } from '../api/content'
import type { CardNote } from '../api/types'
import { BackLink } from '../components/BackLink'
import { LoadError } from '../components/PageStates'
import { useRefusal } from '../components/refusalContext'
import { SortableList } from '../components/SortableList'
import { useToast } from '../components/toastContext'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { notesKey } from '../resources/content'

/** Every note in one list: the home page takes them by occasion, then in this order. */
export function CardNotesOrderPage() {
  useAdminTitle(t.cardNotes.order)
  const client = useQueryClient()
  const toast = useToast()
  const refuse = useRefusal()
  const key = [...notesKey, 'all']
  const { data, error, isPending, refetch } = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => allNotes(signal),
  })
  const occasions = useQuery({
    queryKey: ['admin', 'occasions', 'all'],
    queryFn: ({ signal }) => allOccasions(signal),
  })

  const reorder = useMutation({
    mutationFn: (rows: CardNote[]) => orderNotes(rows.map((row) => row.id)),
    onMutate: async (rows) => {
      await client.cancelQueries({ queryKey: key })
      const before = client.getQueryData<CardNote[]>(key)
      client.setQueryData(key, rows)
      return { before }
    },
    onSuccess: () => toast.success(t.records.ordered),
    onError: (failure, _rows, context) => {
      client.setQueryData(key, context?.before)
      if (failure instanceof ApiError) refuse(failure)
    },
    onSettled: () => client.invalidateQueries({ queryKey: notesKey }),
  })

  return (
    <>
      <BackLink to="/admin/card-notes">{t.cardNotes.back}</BackLink>
      <h1 className="font-serif text-3xl font-bold">{t.cardNotes.order}</h1>
      <p className="mt-1 mb-6 text-muted-foreground">{t.records.orderIntro}</p>

      {isPending && <p role="status">{t.loading}</p>}
      {error && !data && <LoadError error={error} onRetry={() => void refetch()} />}
      {data?.length === 0 && <p className="text-muted-foreground">{t.records.orderEmpty}</p>}
      {data && data.length > 0 && (
        <div className="max-w-2xl">
          <SortableList
            label={t.cardNotes.order}
            items={data}
            getKey={(row) => row.id}
            getName={(row) => row.body.ar}
            disabled={reorder.isPending}
            onReorder={(rows) => reorder.mutate(rows)}
          >
            {(row) => (
              <div className="py-1">
                <p className="font-medium">{row.body.ar}</p>
                <p className="text-xs text-muted-foreground">
                  {occasions.data?.find((o) => o.id === row.occasion_id)?.name.ar}
                </p>
              </div>
            )}
          </SortableList>
        </div>
      )}
    </>
  )
}
