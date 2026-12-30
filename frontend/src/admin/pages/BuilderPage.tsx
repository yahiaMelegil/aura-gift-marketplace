import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  createOption,
  getOption,
  saveOption,
  uploadOptionPicture,
  type BuilderEntity,
} from '../api/builder'
import { ApiError } from '../api/client'
import { deleteMedia } from '../api/settings'
import type { BuilderOption, MediaImage } from '../api/types'
import { CardWritingPreview } from '../components/CardWritingPreview'
import { ImageUpload } from '../components/ImageUpload'
import { LoadError } from '../components/PageStates'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { BUILDER, builderKey } from '../resources/builder'
import { NotFoundPage } from './NotFoundPage'

const TYPES = ['image/png', 'image/webp', 'image/jpeg']

export function BuilderPage({ kind }: { kind: BuilderEntity }) {
  const { id } = useParams()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...builderKey(kind), 'one', id],
    queryFn: ({ signal }) => getOption(kind, id!, signal),
    enabled: !!id,
    refetchOnWindowFocus: false,
    // Never start the form from a remembered copy: a switch in the table may have changed the record.
    gcTime: 0,
  })

  if (id && error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (id && error && !data) return <LoadError error={error} onRetry={() => void refetch()} />
  if (id && isPending) return <p role="status">{t.loading}</p>
  return <BuilderForm key={`${kind}-${id ?? 'new'}`} kind={kind} stored={data} />
}

function BuilderForm({ kind, stored }: { kind: BuilderEntity; stored?: BuilderOption }) {
  const words = t[kind]
  const resource = BUILDER[kind]
  const title = stored?.name.ar ?? words.add
  useAdminTitle(title)
  const client = useQueryClient()
  const navigate = useNavigate()
  const seen = useRef(stored?.updated_at)
  const [created, setCreated] = useState<number | null>(null)

  // After the form is clean again, so leaving is not questioned.
  useEffect(() => {
    if (created !== null) void navigate(`/admin/${kind}/${created}`, { replace: true })
  }, [created, kind, navigate])

  const setPicture = (collection: string, images: MediaImage[]) => {
    client.setQueryData<BuilderOption>(
      [...builderKey(kind), 'one', String(stored!.id)],
      (current) => current && { ...current, media: { ...current.media, [collection]: images } },
    )
    void client.invalidateQueries({ queryKey: builderKey(kind), refetchType: 'none' })
  }

  const preview = stored?.media.preview?.[0]?.url

  return (
    <>
      <Link to={`/admin/${kind}`} className="admin-btn admin-btn-quiet mb-4">
        <ArrowRight aria-hidden className="size-4" />
        {words.back}
      </Link>
      <h1 className="mb-6 font-serif text-3xl font-bold">{title}</h1>

      <section className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="font-serif text-xl font-bold text-primary">{t.builder.pictures}</h2>
        {stored ? (
          <>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">{t.builder.picturesHint}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {resource.collections.map(({ name, min, builtIn }) => (
                <ImageUpload
                  key={name}
                  label={t.builder.images[name]}
                  hint={t.builder.hint(`${min[0]}×${min[1]}`)}
                  types={TYPES}
                  typeError={t.builder.type}
                  image={stored.media[name]?.[0] ?? null}
                  fallback={builtIn(stored.slug)}
                  onUpload={async (file, onProgress) =>
                    setPicture(name, [
                      await uploadOptionPicture(kind, stored.id, name, file, onProgress),
                    ])
                  }
                  onRemove={async (image) => {
                    await deleteMedia(image.id)
                    setPicture(name, [])
                  }}
                />
              ))}
            </div>
          </>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">{t.builder.afterSave}</p>
        )}
      </section>

      <ResourceForm
        schema={resource.schema}
        defaultValues={stored ? resource.values(stored) : resource.empty}
        onSave={async (values) => {
          // updated_at goes back as it was read: the server answers 409 if someone saved in between.
          const saved = stored
            ? await saveOption(kind, stored.id, {
                ...resource.input(values),
                updated_at: seen.current,
              })
            : await createOption(kind, resource.input(values))
          seen.current = saved.updated_at
          await client.invalidateQueries({ queryKey: builderKey(kind), refetchType: 'none' })
          client.setQueryData([...builderKey(kind), 'one', String(saved.id)], saved)
          if (!stored) setCreated(saved.id)
          return resource.values(saved)
        }}
      >
        <div className="space-y-6">
          <ResourceFields sections={resource.sections} existing={!!stored} />
          {kind === 'card-styles' && (
            <CardWritingPreview
              picture={preview ?? (stored && resource.collections[0].builtIn(stored.slug))}
            />
          )}
        </div>
      </ResourceForm>
    </>
  )
}
