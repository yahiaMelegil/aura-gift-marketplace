import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowUpDown, Pencil, Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { allOccasions } from '../api/catalog'
import { ApiError } from '../api/client'
import { deleteNote, listNotes, showNote } from '../api/content'
import type { CardNote } from '../api/types'
import { DataTable, type Column } from '../components/DataTable'
import { DeleteButton } from '../components/DeleteButton'
import { useRefusal } from '../components/refusalContext'
import { useTableParams } from '../components/useTableParams'
import { VisibilityToggle } from '../components/VisibilityToggle'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { notesKey } from '../resources/content'

export function CardNotesPage() {
  const words = t.cardNotes
  useAdminTitle(words.title)
  const client = useQueryClient()
  const refuse = useRefusal()
  const { page, search } = useTableParams()
  const [params, setParams] = useSearchParams()
  const occasion = params.get('occasion') ?? ''
  const occasions = useQuery({
    queryKey: ['admin', 'occasions', 'all'],
    queryFn: ({ signal }) => allOccasions(signal),
  })
  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...notesKey, 'list', page, search, occasion],
    queryFn: ({ signal }) => listNotes({ page, search, occasion }, signal),
    placeholderData: keepPreviousData,
  })
  const reload = () => client.invalidateQueries({ queryKey: notesKey })
  const occasionName = (id: number) => occasions.data?.find((row) => row.id === id)?.name.ar ?? '—'

  const columns: Column<CardNote>[] = [
    {
      key: 'body',
      header: words.body,
      cell: (row) => (
        <div className="min-w-40">
          <p className="font-medium">{row.body.ar}</p>
          <p className="text-xs text-muted-foreground">
            {row.recipient.ar} · {words.sender} {row.sender.ar}
          </p>
        </div>
      ),
    },
    {
      key: 'occasion',
      header: words.occasion,
      cell: (row) => <span>{occasionName(row.occasion_id)}</span>,
    },
    {
      key: 'visible',
      header: t.records.visibility,
      cell: (row) => (
        <VisibilityToggle
          visible={row.is_visible}
          label={words.name(row.body.ar)}
          onRefused={refuse}
          onChange={async (visible) => {
            await showNote(row.id, visible)
            await reload()
          }}
        />
      ),
    },
    {
      key: 'actions',
      header: t.records.actions,
      cell: (row) => (
        <div className="flex gap-2">
          <Link
            to={`/admin/card-notes/${row.id}`}
            className="admin-btn admin-btn-quiet"
            aria-label={t.records.editOf(words.name(row.body.ar))}
          >
            <Pencil aria-hidden className="size-4" />
            {t.records.edit}
          </Link>
          <DeleteButton
            name={words.name(row.body.ar)}
            text={words.deleteText}
            conflict={t.errors.conflict}
            onRefused={refuse}
            onDelete={async () => {
              await deleteNote(row.id)
              await reload()
            }}
          />
        </div>
      ),
    },
  ]

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold">{words.title}</h1>
          <p className="mt-1 text-muted-foreground">{words.intro}</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/card-notes/order" className="admin-btn admin-btn-quiet">
            <ArrowUpDown aria-hidden className="size-4" />
            {t.records.order}
          </Link>
          <Link to="/admin/card-notes/new" className="admin-btn admin-btn-primary">
            <Plus aria-hidden className="size-4" />
            {words.add}
          </Link>
        </div>
      </div>

      <label className="mb-3 flex max-w-sm items-center gap-2 text-sm">
        <span className="shrink-0">{words.occasion}</span>
        <select
          className="field"
          value={occasion}
          onChange={(event) =>
            setParams(event.target.value ? { occasion: event.target.value } : {}, { replace: true })
          }
        >
          <option value="">{words.allOccasions}</option>
          {occasions.data?.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name.ar}
            </option>
          ))}
        </select>
      </label>

      <DataTable
        caption={words.title}
        columns={columns}
        rows={data?.data ?? []}
        getKey={(row) => row.id}
        lastPage={data?.meta.last_page}
        loading={isPending}
        error={error && !data ? (error instanceof ApiError ? error.message : t.errors.server) : ''}
        onRetry={() => void refetch()}
      />
    </>
  )
}
