import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../api/client'
import { deleteMedia, getSettings, saveSettings, uploadBrandImage } from '../api/settings'
import type { AdminSettings, BrandCollection, MediaImage } from '../api/types'
import { ImageUpload } from '../components/ImageUpload'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { settingsSchema, settingsSections, settingsValues } from '../resources/settings'

const KEY = ['admin', 'settings']

/** The pictures, with what the site shows until one is uploaded (files in public/brand). */
const PICTURES: { collection: BrandCollection; fallback: string; min: string; dark?: boolean }[] = [
  { collection: 'logo', fallback: '/brand/aura-logo-480.webp', min: '480×96' },
  { collection: 'mark_dark', fallback: '/brand/aura-mark.svg', min: '256×256' },
  { collection: 'mark_light', fallback: '/brand/aura-mark-light.svg', min: '256×256', dark: true },
]

export function SettingsPage() {
  useAdminTitle(t.settings.title)
  const client = useQueryClient()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: KEY,
    queryFn: ({ signal }) => getSettings(signal),
    // The form holds its own copy while it is edited.
    refetchOnWindowFocus: false,
  })
  const save = useMutation({ mutationFn: saveSettings })

  const setPicture = (collection: BrandCollection, image: MediaImage | null) =>
    client.setQueryData<AdminSettings>(KEY, (current) =>
      current ? { ...current, [collection]: image } : current,
    )

  return (
    <>
      <h1 className="font-serif text-3xl font-bold">{t.settings.title}</h1>
      <p className="mt-1 mb-6 text-muted-foreground">{t.settings.intro}</p>

      {isPending && <p role="status">{t.loading}</p>}

      {error && !data && (
        <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-4">
          <p className="text-sm text-destructive">
            {error instanceof ApiError ? error.message : t.errors.server}
          </p>
          <button
            type="button"
            className="admin-btn admin-btn-quiet mt-3"
            onClick={() => void refetch()}
          >
            {t.unreachable.retry}
          </button>
        </div>
      )}

      {data && (
        <>
          <section className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="font-serif text-xl font-bold text-primary">{t.settings.pictures}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{t.settings.picturesHint}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {PICTURES.map(({ collection, fallback, min, dark }) => (
                <ImageUpload
                  key={collection}
                  label={t.settings[collection]}
                  hint={t.upload.hint(min)}
                  image={data[collection]}
                  fallback={fallback}
                  dark={dark}
                  onUpload={async (file, onProgress) =>
                    setPicture(collection, await uploadBrandImage(collection, file, onProgress))
                  }
                  onRemove={async (image) => {
                    await deleteMedia(image.id)
                    setPicture(collection, null)
                  }}
                />
              ))}
            </div>
          </section>

          <ResourceForm
            schema={settingsSchema}
            defaultValues={settingsValues(data)}
            onSave={async (values) => {
              const stored = await save.mutateAsync(values)
              client.setQueryData(KEY, stored)
              return settingsValues(stored)
            }}
          >
            <ResourceFields sections={settingsSections} />
          </ResourceForm>
        </>
      )}
    </>
  )
}
