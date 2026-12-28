import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { listSections, orderSections, showSection } from '../api/content'
import type { PageKey, SectionRecord } from '../api/types'
import { t } from '../i18n'
import { sectionSpec, sectionsKey } from '../resources/content'
import { LoadError } from './PageStates'
import { useRefusal } from './refusalContext'
import { SortableList } from './SortableList'
import { useToast } from './toastContext'
import { VisibilityToggle } from './VisibilityToggle'

/** The sections of one page: ordered, shown, hidden and opened. */
export function SectionList({ page }: { page: PageKey }) {
  const client = useQueryClient()
  const toast = useToast()
  const refuse = useRefusal()
  const key = [...sectionsKey, 'all']
  const { data, error, isPending, refetch } = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => listSections(signal),
  })
  const rows = data?.filter((section) => section.page_key === page)

  // The server takes every section at once; the new order shows before it answers.
  const reorder = useMutation({
    mutationFn: (all: SectionRecord[]) => orderSections(all.map((section) => section.id)),
    onMutate: async (all) => {
      await client.cancelQueries({ queryKey: key })
      const before = client.getQueryData<SectionRecord[]>(key)
      client.setQueryData(key, all)
      return { before }
    },
    onSuccess: () => toast.success(t.records.ordered),
    onError: (failure, _all, context) => {
      client.setQueryData(key, context?.before)
      if (failure instanceof ApiError) refuse(failure)
    },
    onSettled: () => client.invalidateQueries({ queryKey: sectionsKey }),
  })

  if (isPending) return <p role="status">{t.loading}</p>
  if (error && !data) return <LoadError error={error} onRetry={() => void refetch()} />
  if (!rows?.length) return null

  return (
    <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="font-serif text-xl font-bold text-primary">{t.content.sectionsTitle}</h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">{t.content.sectionsHint}</p>
      <SortableList
        label={t.content.sectionsTitle}
        items={rows}
        getKey={(section) => section.id}
        getName={(section) => sectionSpec(page, section.key).name}
        disabled={reorder.isPending}
        onReorder={(next) => {
          let index = 0
          reorder.mutate(data!.map((row) => (row.page_key === page ? next[index++] : row)))
        }}
      >
        {(section) => {
          const { name } = sectionSpec(page, section.key)
          return (
            <div className="flex flex-wrap items-center gap-x-4">
              <span className="min-w-0 flex-1 basis-32 font-medium">{name}</span>
              <VisibilityToggle
                visible={section.is_visible}
                label={name}
                onRefused={refuse}
                onChange={async (visible) => {
                  await showSection(section.id, visible)
                  await client.invalidateQueries({ queryKey: sectionsKey })
                }}
              />
              <Link
                to={`/admin/sections/${section.id}`}
                className="admin-btn admin-btn-quiet"
                aria-label={t.records.editOf(name)}
              >
                <Pencil aria-hidden className="size-4" />
                {t.records.edit}
              </Link>
            </div>
          )
        }}
      </SortableList>
    </section>
  )
}
