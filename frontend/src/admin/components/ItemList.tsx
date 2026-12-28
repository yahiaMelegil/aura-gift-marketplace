import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Lock, Pencil, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { deleteItem, listItems, orderItems, saveItem } from '../api/content'
import type { SectionItem, SectionRecord } from '../api/types'
import { t } from '../i18n'
import { sectionsKey, type SectionSpecification } from '../resources/content'
import { DeleteButton } from './DeleteButton'
import { LoadError } from './PageStates'
import { useRefusal } from './refusalContext'
import { SortableList } from './SortableList'
import { useToast } from './toastContext'
import { VisibilityToggle } from './VisibilityToggle'

/**
 * The items of a section. A fixed one is edited only; the others are also added, deleted, hidden and ordered,
 * within the section's count.
 */
export function ItemList({
  section,
  spec,
}: {
  section: SectionRecord
  spec: NonNullable<SectionSpecification['items']>
}) {
  const client = useQueryClient()
  const toast = useToast()
  const refuse = useRefusal()
  const key = [...sectionsKey, 'items', section.id]
  const { data, error, isPending, refetch } = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => listItems(section.id, signal),
  })
  const reload = () => client.invalidateQueries({ queryKey: key })
  const fixed = !!spec.fixed

  const reorder = useMutation({
    mutationFn: (rows: SectionItem[]) =>
      orderItems(
        section.id,
        rows.map((row) => row.id),
      ),
    onMutate: async (rows) => {
      await client.cancelQueries({ queryKey: key })
      const before = client.getQueryData<SectionItem[]>(key)
      client.setQueryData(key, rows)
      return { before }
    },
    onSuccess: () => toast.success(t.records.ordered),
    onError: (failure, _rows, context) => {
      client.setQueryData(key, context?.before)
      if (failure instanceof ApiError) refuse(failure)
    },
    onSettled: reload,
  })

  const full = !!data && data.length >= section.max_items
  const nameOf = (item: SectionItem) =>
    item.title?.ar ?? item.text?.ar ?? t.content.numbered(spec.noun, (data?.indexOf(item) ?? 0) + 1)

  const row = (item: SectionItem) => (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <div className="min-w-0 flex-1 basis-40 py-1">
        {item.title && <p className="font-medium">{item.title.ar}</p>}
        <p className={item.title ? 'text-xs text-muted-foreground' : 'font-medium'}>
          {item.text?.ar}
        </p>
      </div>
      {!fixed && (
        <VisibilityToggle
          visible={item.is_visible}
          label={nameOf(item)}
          onRefused={refuse}
          onChange={async (is_visible) => {
            const texts = Object.fromEntries(
              spec.fields.map(({ name }) => [name, item[name as 'text']]),
            )
            await saveItem(section.id, item.id, { ...texts, is_visible })
            await reload()
          }}
        />
      )}
      <Link
        to={`/admin/sections/${section.id}/items/${item.id}`}
        className="admin-btn admin-btn-quiet"
        aria-label={t.records.editOf(nameOf(item))}
      >
        <Pencil aria-hidden className="size-4" />
        {t.records.edit}
      </Link>
      {!fixed && (
        <DeleteButton
          name={nameOf(item)}
          text={t.content.itemDeleteText}
          conflict={t.errors.conflict}
          onRefused={refuse}
          onDelete={async () => {
            await deleteItem(section.id, item.id)
            await reload()
          }}
        />
      )}
    </div>
  )

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex-1 font-serif text-xl font-bold text-primary">{spec.title}</h2>
        {!fixed && data && (
          <span className="text-sm text-muted-foreground">
            {t.content.count(data.length, section.max_items)}
          </span>
        )}
        {!fixed &&
          (full ? (
            <button type="button" className="admin-btn admin-btn-primary" disabled>
              <Plus aria-hidden className="size-4" />
              {t.content.addOf(spec.noun)}
            </button>
          ) : (
            <Link
              to={`/admin/sections/${section.id}/items/new`}
              className="admin-btn admin-btn-primary"
            >
              <Plus aria-hidden className="size-4" />
              {t.content.addOf(spec.noun)}
            </Link>
          ))}
      </div>
      {fixed && (
        <p className="mt-2 flex gap-2 rounded-xl border border-secondary bg-accent/60 p-3 text-sm">
          <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          {t.content.fixed}
        </p>
      )}
      {!fixed && full && (
        <p className="mt-2 text-sm text-muted-foreground">{t.content.full(section.max_items)}</p>
      )}

      <div className="mt-4">
        {isPending && <p role="status">{t.loading}</p>}
        {error && !data && <LoadError error={error} onRetry={() => void refetch()} />}
        {data?.length === 0 && <p className="text-muted-foreground">{t.content.noItems}</p>}
        {data && data.length > 0 && !fixed && (
          <SortableList
            label={spec.title}
            items={data}
            getKey={(item) => item.id}
            getName={nameOf}
            disabled={reorder.isPending}
            onReorder={(rows) => reorder.mutate(rows)}
          >
            {row}
          </SortableList>
        )}
        {data && fixed && (
          <ol aria-label={spec.title} className="space-y-2">
            {data.map((item) => (
              <li key={item.id} className="rounded-xl border border-border bg-card p-3">
                {row(item)}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  )
}
