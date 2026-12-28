import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useWatch } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router'
import { formatAmount } from '../../lib/placeholders'
import { ApiError } from '../api/client'
import { createItem, getSection, listItems, saveItem, uploadItemImage } from '../api/content'
import { deleteMedia, getSettings } from '../api/settings'
import type { MediaImage, SectionItem, SectionRecord } from '../api/types'
import { BackLink } from '../components/BackLink'
import { LoadError } from '../components/PageStates'
import { Picture } from '../components/Picture'
import { PlainTextNote } from '../components/PlainTextNote'
import { useRefusal } from '../components/refusalContext'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import {
  itemSchema,
  sectionSpec,
  sectionsKey,
  textValues,
  type SectionSpecification,
} from '../resources/content'
import type { SectionSpec } from '../resources/types'
import { NotFoundPage } from './NotFoundPage'

type Values = Record<string, unknown>
type Items = NonNullable<SectionSpecification['items']>

export function SectionItemPage() {
  const { sectionId = '', itemId } = useParams()
  const section = useQuery({
    queryKey: [...sectionsKey, 'one', sectionId],
    queryFn: ({ signal }) => getSection(sectionId, signal),
    refetchOnWindowFocus: false,
  })
  // There is no endpoint for one item: it is found in its section's list.
  const items = useQuery({
    queryKey: [...sectionsKey, 'items', Number(sectionId)],
    queryFn: ({ signal }) => listItems(sectionId, signal),
    refetchOnWindowFocus: false,
    refetchOnMount: 'always',
  })

  const error = section.error ?? items.error
  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (error && !(section.data && items.data)) {
    return (
      <LoadError
        error={error}
        onRetry={() => {
          void section.refetch()
          void items.refetch()
        }}
      />
    )
  }
  if (!section.data || !items.data || !items.isFetchedAfterMount) {
    return <p role="status">{t.loading}</p>
  }

  const spec = sectionSpec(section.data.page_key, section.data.key).items
  const index = items.data.findIndex((item) => String(item.id) === itemId)
  // A fixed section takes no new item.
  if (!spec || (itemId ? index < 0 : spec.fixed)) return <NotFoundPage />

  return (
    <ItemForm
      key={itemId ?? 'new'}
      section={section.data}
      spec={spec}
      stored={items.data[index]}
      index={itemId ? index : items.data.length}
    />
  )
}

/** The text as the site will show it, with the amount filled in. */
function Preview() {
  const text = useWatch({ name: 'text.ar' }) as string | undefined
  const settings = useQuery({
    queryKey: ['admin', 'settings'],
    queryFn: ({ signal }) => getSettings(signal),
  })
  if (!text?.includes('{free_delivery}') || !settings.data) return null
  const amount = formatAmount(settings.data.free_delivery_threshold_agorot / 100)

  return (
    <p className="rounded-xl border border-border bg-card p-4 text-sm">
      <span className="font-bold">{t.content.preview}</span>{' '}
      {text.replaceAll('{free_delivery}', amount)}
    </p>
  )
}

function ItemForm({
  section,
  spec,
  stored,
  index,
}: {
  section: SectionRecord
  spec: Items
  stored?: SectionItem
  index: number
}) {
  const title = stored ? t.content.numbered(spec.noun, index + 1) : t.content.addOf(spec.noun)
  useAdminTitle(title)
  const client = useQueryClient()
  const navigate = useNavigate()
  const refuse = useRefusal()
  const [created, setCreated] = useState<number | null>(null)
  const [image, setImage] = useState<MediaImage | null>(stored?.image ?? null)
  const back = `/admin/sections/${section.id}`
  const picture = spec.images?.[index]

  // After the form is clean again, so leaving is not questioned.
  useEffect(() => {
    if (created !== null) void navigate(`${back}/items/${created}`, { replace: true })
  }, [created, back, navigate])

  const values = (item?: SectionItem): Values => ({
    ...textValues(spec.fields, item && { ...item }),
    is_visible: item?.is_visible ?? true,
  })

  const sections: SectionSpec[] = [
    {
      title: title,
      fields: [
        ...spec.fields.map((field) => ({
          type: 'bilingual' as const,
          name: field.name,
          label: field.label,
          multiline: field.multiline,
        })),
        ...(spec.fixed
          ? []
          : [{ type: 'checkbox' as const, name: 'is_visible', label: t.content.itemVisible }]),
      ],
    },
  ]

  const keep = () =>
    client.invalidateQueries({
      queryKey: [...sectionsKey, 'items', section.id],
      refetchType: 'none',
    })

  return (
    <>
      <BackLink to={back}>{t.content.backToSection}</BackLink>
      <h1 className="mb-6 font-serif text-3xl font-bold">
        {sectionSpec(section.page_key, section.key).name}: {title}
      </h1>

      {picture && stored && (
        <div className="mb-6 max-w-md">
          <Picture
            spec={picture}
            image={image}
            onUpload={async (file, progress) => {
              setImage(await uploadItemImage(section.id, stored.id, file, progress))
              await keep()
            }}
            onRemove={async (old) => {
              await deleteMedia(old.id)
              setImage(null)
              await keep()
            }}
          />
        </div>
      )}

      <ResourceForm<Values>
        schema={itemSchema(spec.fields)}
        defaultValues={values(stored)}
        onRefused={refuse}
        onSave={async (next) => {
          const saved = stored
            ? await saveItem(section.id, stored.id, next)
            : await createItem(section.id, next)
          await keep()
          if (!stored) setCreated(saved.id)
          return values(saved)
        }}
      >
        <div className="space-y-6">
          <PlainTextNote />
          <ResourceFields sections={sections} />
          <Preview />
        </div>
      </ResourceForm>
    </>
  )
}
