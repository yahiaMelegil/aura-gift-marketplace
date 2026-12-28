import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../api/client'
import { getSection, listPages, saveSection, uploadSectionImage } from '../api/content'
import { deleteMedia } from '../api/settings'
import type { Bilingual, MediaImage, SectionRecord } from '../api/types'
import { BackLink } from '../components/BackLink'
import { ItemList } from '../components/ItemList'
import { LoadError } from '../components/PageStates'
import { Picture } from '../components/Picture'
import { PlainTextNote } from '../components/PlainTextNote'
import { useRefusal } from '../components/refusalContext'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import {
  emptied,
  pagesKey,
  sectionSchema,
  sectionSpec,
  sectionsKey,
  textValues,
  type TextSpec,
} from '../resources/content'
import { NotFoundPage } from './NotFoundPage'

export function SectionPage() {
  const { sectionId = '' } = useParams()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...sectionsKey, 'one', sectionId],
    queryFn: ({ signal }) => getSection(sectionId, signal),
    refetchOnWindowFocus: false,
    gcTime: 0,
  })

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (error && !data) return <LoadError error={error} onRetry={() => void refetch()} />
  if (isPending) return <p role="status">{t.loading}</p>
  return <Section key={data.id} stored={data} />
}

function Section({ stored }: { stored: SectionRecord }) {
  const spec = sectionSpec(stored.page_key, stored.key)
  useAdminTitle(spec.name)
  const client = useQueryClient()
  const pages = useQuery({
    queryKey: [...pagesKey, 'all'],
    queryFn: ({ signal }) => listPages(signal),
  })
  const page = pages.data?.find((row) => row.key === stored.page_key)

  const setPicture = (collection: string, images: MediaImage[]) =>
    client.setQueryData<SectionRecord>(
      [...sectionsKey, 'one', String(stored.id)],
      (current) => current && { ...current, media: { ...current.media, [collection]: images } },
    )

  const empty = !spec.fields.length && !spec.items && !spec.images

  return (
    <>
      <BackLink to={page ? `/admin/pages/${page.id}` : '/admin/pages'}>
        {t.content.backToPage}
      </BackLink>
      <h1 className="font-serif text-3xl font-bold">
        {t.content.pageNames[stored.page_key]}: {spec.name}
      </h1>
      <p className="mt-1 mb-6 text-muted-foreground">
        {stored.is_visible
          ? t.content.sectionHint(t.content.pageNames[stored.page_key])
          : t.content.hidden}
      </p>

      <div className="space-y-6">
        {spec.note && (
          <p className="rounded-xl border border-border bg-card p-4 text-sm">
            {spec.note.text}{' '}
            {spec.note.to && (
              <Link
                to={spec.note.to}
                className="inline-flex min-h-11 items-center font-bold text-primary underline"
              >
                {spec.note.link}
              </Link>
            )}
          </p>
        )}
        {(spec.fields.length > 0 || spec.items) && <PlainTextNote />}
        {spec.fields.length > 0 && <SectionForm stored={stored} fields={spec.fields} />}
        {spec.items && <ItemList section={stored} spec={spec.items} />}
        {spec.images && (
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="font-serif text-xl font-bold text-primary">{t.content.pictures}</h2>
            <p className="mt-1 mb-4 text-sm text-muted-foreground">{t.builder.picturesHint}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {spec.images.map((picture) => (
                <Picture
                  key={picture.name}
                  spec={picture}
                  image={stored.media[picture.name]?.[0] ?? null}
                  onUpload={async (file, progress) =>
                    setPicture(picture.name, [
                      await uploadSectionImage(stored.id, picture.name, file, progress),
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
        )}
        {empty && !spec.note && <p>{t.content.nothing}</p>}
      </div>
    </>
  )
}

function SectionForm({ stored, fields }: { stored: SectionRecord; fields: TextSpec[] }) {
  const client = useQueryClient()
  const refuse = useRefusal()
  const seen = useRef(stored.updated_at)

  return (
    <ResourceForm<Record<string, Bilingual>>
      schema={sectionSchema(fields)}
      defaultValues={textValues(fields, { ...stored })}
      onRefused={refuse}
      onSave={async (values) => {
        const texts = Object.fromEntries(fields.map(({ name }) => [name, emptied(values[name])]))
        // Showing and hiding belongs to the page's list; a change there makes this form stale (409).
        const saved = await saveSection(stored.id, {
          ...texts,
          is_visible: stored.is_visible,
          updated_at: seen.current,
        })
        seen.current = saved.updated_at
        await client.invalidateQueries({ queryKey: sectionsKey, refetchType: 'none' })
        return textValues(fields, { ...saved })
      }}
    >
      <ResourceFields
        sections={[
          {
            title: t.content.sectionTexts,
            fields: fields.map((field) => ({
              type: 'bilingual',
              name: field.name,
              label: field.label,
              multiline: field.multiline,
              optional: true,
            })),
          },
        ]}
      />
    </ResourceForm>
  )
}
