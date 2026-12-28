import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import { useParams } from 'react-router'
import { z } from 'zod'
import { allOccasions } from '../api/catalog'
import { ApiError } from '../api/client'
import { getScene, saveScene, uploadSceneImage } from '../api/content'
import { deleteMedia } from '../api/settings'
import type { HeroScene, MediaImage, Occasion } from '../api/types'
import { BackLink } from '../components/BackLink'
import { LoadError } from '../components/PageStates'
import { Picture } from '../components/Picture'
import { PlainTextNote } from '../components/PlainTextNote'
import { useRefusal } from '../components/refusalContext'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { scenesKey, type PictureSpec } from '../resources/content'
import { words } from '../resources/rules'
import type { SectionSpec } from '../resources/types'
import { NotFoundPage } from './NotFoundPage'

const between = (min: number, max: number) => {
  const message = t.form.range(min, max)
  return z.number({ error: message }).min(min, message).max(max, message)
}

const schema = z.object({
  label: words(40),
  message: words(60),
  alt: words(200),
  occasion_id: z.number().nullable(),
  card_x: between(0, 100),
  card_y: between(0, 100),
  card_rotate: between(-45, 45),
  tint_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, t.builder.badColor),
})

type Values = z.infer<typeof schema>

const values = (scene: HeroScene): Values => ({
  label: scene.label,
  message: scene.message,
  alt: scene.alt,
  occasion_id: scene.occasion_id,
  card_x: scene.card_x,
  card_y: scene.card_y,
  card_rotate: scene.card_rotate,
  tint_color: scene.tint_color,
})

const textSections: SectionSpec[] = [
  {
    title: t.scenes.texts,
    fields: [
      { type: 'bilingual', name: 'label', label: t.scenes.label },
      { type: 'bilingual', name: 'message', label: t.scenes.message },
      { type: 'bilingual', name: 'alt', label: t.scenes.alt, multiline: true },
    ],
  },
]
const cardSections: SectionSpec[] = [
  {
    title: t.scenes.card,
    hint: t.scenes.cardHint,
    fields: [
      { type: 'number', name: 'card_x', label: t.scenes.x, min: 0, max: 100 },
      { type: 'number', name: 'card_y', label: t.scenes.y, min: 0, max: 100 },
      { type: 'number', name: 'card_rotate', label: t.scenes.rotate, min: -45, max: 45 },
      { type: 'color', name: 'tint_color', label: t.scenes.tint },
    ],
  },
]

const pictures = (slug: string): PictureSpec[] => [
  {
    name: 'art',
    label: t.scenes.art,
    min: [1672, 941],
    cutOut: true,
    builtIn: `/images/hero/aura-${slug}.webp`,
  },
  {
    name: 'icon',
    label: t.scenes.icon,
    min: [96, 96],
    cutOut: true,
    builtIn: `/images/hero/aura-icon-${slug}.webp`,
  },
]

export function HeroScenePage() {
  const { id = '' } = useParams()
  const scene = useQuery({
    queryKey: [...scenesKey, 'one', id],
    queryFn: ({ signal }) => getScene(id, signal),
    refetchOnWindowFocus: false,
    gcTime: 0,
  })
  const occasions = useQuery({
    queryKey: ['admin', 'occasions', 'all'],
    queryFn: ({ signal }) => allOccasions(signal),
  })

  const error = scene.error ?? occasions.error
  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (error && !(scene.data && occasions.data)) {
    return (
      <LoadError
        error={error}
        onRetry={() => {
          void scene.refetch()
          void occasions.refetch()
        }}
      />
    )
  }
  if (!scene.data || !occasions.data) return <p role="status">{t.loading}</p>
  return <SceneForm key={scene.data.id} stored={scene.data} occasions={occasions.data} />
}

/** The message on the artwork, placed as the home page places it. */
function Preview({ picture }: { picture: string }) {
  const [message, x, y, rotate, tint] = useWatch({
    name: ['message.ar', 'card_x', 'card_y', 'card_rotate', 'tint_color'],
  }) as [string, number, number, number, string]

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="mb-3 font-serif text-xl font-bold text-primary">{t.scenes.preview}</h2>
      <div
        dir="ltr"
        className="@container relative max-w-2xl overflow-hidden rounded-xl"
        style={{ backgroundColor: tint }}
      >
        <img src={picture} alt="" className="block w-full" />
        <p
          dir="rtl"
          className="absolute w-1/4 -translate-x-1/2 -translate-y-1/2 text-center font-display text-[2.7cqw] leading-snug font-bold text-primary"
          style={{ left: `${x}%`, top: `${y}%`, rotate: `${rotate || 0}deg` }}
        >
          {message}
        </p>
      </div>
    </section>
  )
}

function OccasionSelect({ occasions }: { occasions: Occasion[] }) {
  const { register } = useFormContext()
  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <label className="block text-sm font-semibold">
        {t.scenes.occasion}
        <select
          className="field mt-2 block max-w-sm"
          {...register('occasion_id', {
            setValueAs: (value) => (value === '' || value === null ? null : Number(value)),
          })}
        >
          <option value="">{t.scenes.noOccasion}</option>
          {occasions.map((occasion) => (
            <option key={occasion.id} value={occasion.id}>
              {occasion.name.ar}
            </option>
          ))}
        </select>
      </label>
    </section>
  )
}

function SceneForm({ stored, occasions }: { stored: HeroScene; occasions: Occasion[] }) {
  useAdminTitle(stored.label.ar)
  const client = useQueryClient()
  const refuse = useRefusal()
  const seen = useRef(stored.updated_at)

  const setPicture = (collection: string, images: MediaImage[]) =>
    client.setQueryData<HeroScene>(
      [...scenesKey, 'one', String(stored.id)],
      (current) => current && { ...current, media: { ...current.media, [collection]: images } },
    )

  const art = stored.media.art?.[0]?.url ?? pictures(stored.slug)[0].builtIn!

  return (
    <>
      <BackLink to="/admin/hero-scenes">{t.scenes.back}</BackLink>
      <h1 className="mb-6 font-serif text-3xl font-bold">{stored.label.ar}</h1>

      <section className="mb-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="font-serif text-xl font-bold text-primary">{t.content.pictures}</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">{t.builder.picturesHint}</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {pictures(stored.slug).map((picture) => (
            <Picture
              key={picture.name}
              spec={picture}
              image={stored.media[picture.name]?.[0] ?? null}
              onUpload={async (file, progress) =>
                setPicture(picture.name, [
                  await uploadSceneImage(stored.id, picture.name, file, progress),
                ])
              }
              onRemove={async (image) => {
                await deleteMedia(image.id)
                setPicture(picture.name, [])
              }}
            />
          ))}
        </div>
      </section>

      <ResourceForm<Values>
        schema={schema}
        defaultValues={values(stored)}
        onRefused={refuse}
        onSave={async (next) => {
          const saved = await saveScene(stored.id, { ...next, updated_at: seen.current })
          seen.current = saved.updated_at
          await client.invalidateQueries({ queryKey: scenesKey, refetchType: 'none' })
          return values(saved)
        }}
      >
        <div className="space-y-6">
          <PlainTextNote />
          <ResourceFields sections={textSections} />
          <OccasionSelect occasions={occasions} />
          <ResourceFields sections={cardSections} />
          <Preview picture={art} />
        </div>
      </ResourceForm>
    </>
  )
}
