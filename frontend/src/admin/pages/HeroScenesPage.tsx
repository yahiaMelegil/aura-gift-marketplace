import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '../api/client'
import { listScenes, orderScenes } from '../api/content'
import type { HeroScene } from '../api/types'
import { LoadError } from '../components/PageStates'
import { useRefusal } from '../components/refusalContext'
import { SortableList } from '../components/SortableList'
import { useToast } from '../components/toastContext'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { scenesKey } from '../resources/content'

/** The three scenes of the home hero. */
export function HeroScenesPage() {
  useAdminTitle(t.scenes.title)
  const client = useQueryClient()
  const toast = useToast()
  const refuse = useRefusal()
  const key = [...scenesKey, 'all']
  const { data, error, isPending, refetch } = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => listScenes(signal),
  })

  const reorder = useMutation({
    mutationFn: (rows: HeroScene[]) => orderScenes(rows.map((row) => row.id)),
    onMutate: async (rows) => {
      await client.cancelQueries({ queryKey: key })
      const before = client.getQueryData<HeroScene[]>(key)
      client.setQueryData(key, rows)
      return { before }
    },
    onSuccess: () => toast.success(t.scenes.ordered),
    onError: (failure, _rows, context) => {
      client.setQueryData(key, context?.before)
      if (failure instanceof ApiError) refuse(failure)
    },
    onSettled: () => client.invalidateQueries({ queryKey: scenesKey }),
  })

  return (
    <>
      <h1 className="font-serif text-3xl font-bold">{t.scenes.title}</h1>
      <p className="mt-1 text-muted-foreground">{t.scenes.intro}</p>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">{t.scenes.mobileNote}</p>

      {isPending && <p role="status">{t.loading}</p>}
      {error && !data && <LoadError error={error} onRetry={() => void refetch()} />}
      {data && (
        <div className="max-w-3xl">
          <SortableList
            label={t.scenes.title}
            items={data}
            getKey={(scene) => scene.id}
            getName={(scene) => scene.label.ar}
            disabled={reorder.isPending}
            onReorder={(rows) => reorder.mutate(rows)}
          >
            {(scene) => (
              <div className="flex flex-wrap items-center gap-3">
                <img
                  src={scene.media.art?.[0]?.url ?? `/images/hero/aura-${scene.slug}-720.webp`}
                  alt=""
                  width={128}
                  height={72}
                  className="h-18 w-32 rounded-lg object-cover"
                  style={{ backgroundColor: scene.tint_color }}
                />
                <div className="min-w-0 flex-1 basis-24">
                  <p className="font-medium">{scene.label.ar}</p>
                  <p className="text-xs text-muted-foreground">{scene.message.ar}</p>
                </div>
                <Link
                  to={`/admin/hero-scenes/${scene.id}`}
                  className="admin-btn admin-btn-quiet"
                  aria-label={t.scenes.editOf(scene.label.ar)}
                >
                  <Pencil aria-hidden className="size-4" />
                  {t.records.edit}
                </Link>
              </div>
            )}
          </SortableList>
        </div>
      )}
    </>
  )
}
