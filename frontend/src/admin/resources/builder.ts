import { z } from 'zod'
import { assetIds, packagingImage } from '../../lib/builderAssets'
import type { BuilderEntity } from '../api/builder'
import type { BuilderOption, Packaging, Role } from '../api/types'
import { t } from '../i18n'
import { slugRule, words } from './rules'
import type { SectionSpec } from './types'

/*
 * The builder's three kinds of option, described. The rules repeat the server's (Save*Request), and the
 * picture sizes repeat BuilderImages on the server.
 */
export const BUILDER_KINDS: BuilderEntity[] = ['packagings']
export const builderRoles: Role[] = ['admin']
export const builderKey = (kind: BuilderEntity) => ['admin', kind]

const price = z
  .number({ error: t.settings.badAmount })
  .int()
  .min(0)
  .max(100_000_000, t.settings.badAmount)

const count = (min: number, max: number) => {
  const message = t.form.whole(min, max)
  return z.number({ error: message }).int(message).min(min, message).max(max, message)
}

const common = { slug: slugRule, name: words(60), price_agorot: price, is_visible: z.boolean() }

type Values = Record<string, unknown>

export interface Collection {
  name: 'image'
  min: [number, number]
  /** The site's own picture of this record, if it has one. */
  builtIn: (slug: string) => string | undefined
}

export interface BuilderResource {
  schema: z.ZodType<Values, Values>
  empty: Values
  values: (record: BuilderOption) => Values
  /** What is sent: the form's values, shaped as the server expects them. */
  input: (values: Values) => Values
  sections: SectionSpec[]
  collections: Collection[]
}

const own = (ids: string[], url: (id: string) => string) => (slug: string) =>
  ids.includes(slug) ? url(slug) : undefined

const names: SectionSpec['fields'] = [
  { type: 'bilingual', name: 'name', label: t.records.name },
  { type: 'money', name: 'price_agorot', label: t.builder.price },
  { type: 'text', name: 'slug', label: t.records.slug, ltr: true, hint: t.records.slugHint },
]
const visible: SectionSpec['fields'][number] = {
  type: 'checkbox',
  name: 'is_visible',
  label: t.builder.visible,
}

const base = { slug: '', name: { ar: '', en: '' }, price_agorot: Number.NaN, is_visible: true }
const basics = ({ slug, name, price_agorot, is_visible }: BuilderOption) => ({
  slug,
  name,
  price_agorot,
  is_visible,
})

export const BUILDER: Record<BuilderEntity, BuilderResource> = {
  packagings: {
    schema: z.object({ ...common, description: words(200), capacity: count(1, 30) }),
    empty: { ...base, description: { ar: '', en: '' }, capacity: Number.NaN },
    values: (record) => {
      const { description, capacity } = record as Packaging
      return { ...basics(record), description, capacity }
    },
    input: (values) => values,
    sections: [
      {
        title: t.products.basics,
        fields: [
          ...names,
          {
            type: 'number',
            name: 'capacity',
            label: t.builder.capacity,
            min: 1,
            max: 30,
            hint: t.builder.capacityHint,
          },
          { type: 'bilingual', name: 'description', label: t.builder.description, multiline: true },
        ],
      },
      { title: t.builder.state, fields: [visible] },
    ],
    collections: [
      { name: 'image', min: [768, 512], builtIn: own(assetIds.packaging, packagingImage) },
    ],
  },
}
