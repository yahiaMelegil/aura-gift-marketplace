import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { useParams } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../api/client'
import { getPage, savePage, uploadPageImage } from '../api/content'
import { deleteMedia } from '../api/settings'
import type { MediaImage, PageBlock, PageRecord } from '../api/types'
import { BackLink } from '../components/BackLink'
import { BlocksFields } from '../components/BlocksFields'
import { ImageUpload } from '../components/ImageUpload'
import { LoadError } from '../components/PageStates'
import { PlainTextNote } from '../components/PlainTextNote'
import { useRefusal } from '../components/refusalContext'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { SectionList } from '../components/SectionList'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { canHide, emptied, hasBlocks, optionalWords, pagesKey } from '../resources/content'
import { words } from '../resources/rules'
import type { SectionSpec } from '../resources/types'
import { NotFoundPage } from './NotFoundPage'

const block = z.object({
  type: z.enum(['heading', 'paragraph', 'list']),
  text: words(5000),
})

const schema = z.object({
  title: words(80),
  lead: optionalWords(300),
  seo_title: optionalWords(80),
  seo_description: optionalWords(200),
  blocks: z.array(block),
  is_visible: z.boolean(),
})

type Values = z.infer<typeof schema>

const none = { ar: '', en: '' }
const values = (page: PageRecord): Values => ({
  title: page.title,
  lead: page.lead ?? none,
  seo_title: page.seo_title ?? none,
  seo_description: page.seo_description ?? none,
  blocks: page.blocks as PageBlock[],
  is_visible: page.is_visible,
})

const sections = (page: PageRecord): SectionSpec[] => [
  {
    title: t.content.texts,
    fields: [
      { type: 'bilingual', name: 'title', label: t.content.pageTitle },
      { type: 'bilingual', name: 'lead', label: t.content.lead, optional: true, multiline: true },
    ],
  },
  {
    title: t.content.search,
    fields: [
      {
        type: 'bilingual',
        name: 'seo_title',
        label: t.content.seoTitle,
        optional: true,
        hint: t.content.seoTitleHint,
      },
      {
        type: 'bilingual',
        name: 'seo_description',
        label: t.content.seoDescription,
        optional: true,
        multiline: true,
      },
    ],
  },
  ...(canHide(page.key)
    ? [
        {
          title: t.products.state,
          fields: [
            {
              type: 'checkbox' as const,
              name: 'is_visible',
              label: t.content.visibleOnSite,
              hint: t.content.hiddenHint,
            },
          ],
        },
      ]
    : []),
]

export function PagePage() {
  const { id = '' } = useParams()
  const { data, error, isPending, refetch } = useQuery({
    queryKey: [...pagesKey, 'one', id],
    queryFn: ({ signal }) => getPage(id, signal),
    refetchOnWindowFocus: false,
    // Never start the form from a remembered copy.
    gcTime: 0,
  })

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (error && !data) return <LoadError error={error} onRetry={() => void refetch()} />
  if (isPending) return <p role="status">{t.loading}</p>
  return <PageForm key={data.id} stored={data} />
}

function PageForm({ stored }: { stored: PageRecord }) {
  const name = t.content.pageNames[stored.key]
  useAdminTitle(name)
  const client = useQueryClient()
  const refuse = useRefusal()
  const seen = useRef(stored.updated_at)

  const setPicture = (images: MediaImage[]) =>
    client.setQueryData<PageRecord>(
      [...pagesKey, 'one', String(stored.id)],
      (current) => current && { ...current, media: { ...current.media, og: images } },
    )

  return (
    <>
      <BackLink to="/admin/pages">{t.content.back}</BackLink>
      <h1 className="mb-6 font-serif text-3xl font-bold">{name}</h1>

      <ResourceForm<Values>
        schema={schema}
        defaultValues={values(stored)}
        onRefused={refuse}
        onSave={async (next) => {
          const saved = await savePage(stored.id, {
            title: next.title,
            lead: emptied(next.lead),
            seo_title: emptied(next.seo_title),
            seo_description: emptied(next.seo_description),
            // Only the written pages show blocks; the others keep whatever they hold.
            ...(hasBlocks(stored.key) && { blocks: next.blocks }),
            is_visible: next.is_visible,
            updated_at: seen.current,
          })
          seen.current = saved.updated_at
          await client.invalidateQueries({ queryKey: pagesKey, refetchType: 'none' })
          return values(saved)
        }}
      >
        <div className="space-y-6">
          <PlainTextNote />
          <ResourceFields sections={sections(stored)} />
          {hasBlocks(stored.key) && <BlocksFields />}
        </div>
      </ResourceForm>

      <SectionList page={stored.key} />

      <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <h2 className="font-serif text-xl font-bold text-primary">{t.content.share}</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">{t.content.shareHint}</p>
        <div className="max-w-md">
          <ImageUpload
            label={t.content.share}
            hint={t.builder.hint('1200×630')}
            types={['image/png', 'image/webp', 'image/jpeg']}
            typeError={t.builder.type}
            image={stored.media.og?.[0] ?? null}
            onRefused={refuse}
            onUpload={async (file, progress) =>
              setPicture([await uploadPageImage(stored.id, 'og', file, progress)])
            }
            onRemove={async (image) => {
              await deleteMedia(image.id)
              setPicture([])
            }}
          />
        </div>
      </section>
    </>
  )
}
