import { z } from 'zod'
import {
  cardPreviewImage,
  cardPaperImage,
  packagingImage,
  productImage,
  assetIds,
} from '../../lib/builderAssets'
import type { BuilderEntity } from '../api/builder'
import type { BoxItem, BuilderOption, CardStyle, Packaging, Role } from '../api/types'
import { t } from '../i18n'
import { slugRule, words } from './rules'
import type { SectionSpec } from './types'

/*
 * The builder's three kinds of option, described. The rules repeat the server's (Save*Request), and the
 * picture sizes repeat BuilderImages on the server.
 */
export const BUILDER_KINDS: BuilderEntity[] = ['packagings', 'box-items', 'card-styles']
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

const margin = z
  .number({ error: t.form.range(0, 90) })
  .min(0, t.form.range(0, 90))
  .max(90, t.form.range(0, 90))

const color = z.string().regex(/^#[0-9A-Fa-f]{6}$/, t.builder.badColor)

const common = { slug: slugRule, name: words(60), price_agorot: price, is_visible: z.boolean() }

/** Both languages or neither. */
const kindWords = z
  .object({
    ar: z.string().trim().max(40, t.form.tooLong(40)),
    en: z.string().trim().max(40, t.form.tooLong(40)),
  })
  .superRefine((value, context) => {
    if (!value.ar === !value.en) return
    context.addIssue({ code: 'custom', message: t.form.required, path: [value.ar ? 'en' : 'ar'] })
  })

type Values = Record<string, unknown>

export interface Collection {
  name: 'image' | 'paper' | 'preview'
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
  {
    type: 'text',
    name: 'slug',
    label: t.records.slug,
    ltr: true,
    setOnce: true,
    hint: t.records.slugHint,
  },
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
  'box-items': {
    schema: z.object({
      ...common,
      kind: kindWords,
      slots: count(1, 30),
      is_available: z.boolean(),
    }),
    empty: { ...base, kind: { ar: '', en: '' }, slots: 1, is_available: true },
    values: (record) => {
      const { kind, slots, is_available } = record as BoxItem
      return { ...basics(record), kind: kind ?? { ar: '', en: '' }, slots, is_available }
    },
    input: (values) => {
      const kind = values.kind as { ar: string }
      return { ...values, kind: kind.ar ? kind : null }
    },
    sections: [
      {
        title: t.products.basics,
        fields: [
          ...names,
          {
            type: 'number',
            name: 'slots',
            label: t.builder.slots,
            min: 1,
            max: 30,
            hint: t.builder.slotsHint,
          },
          {
            type: 'bilingual',
            name: 'kind',
            label: t.builder.kind,
            optional: true,
            hint: t.builder.kindHint,
          },
        ],
      },
      {
        title: t.builder.state,
        fields: [
          { type: 'checkbox', name: 'is_available', label: t.products.isAvailable },
          visible,
        ],
      },
    ],
    collections: [
      { name: 'image', min: [480, 384], builtIn: own(assetIds.products, productImage) },
    ],
  },
  'card-styles': {
    schema: z.object({
      ...common,
      bg_color: color,
      ink_color: color,
      text_area: z
        .object({ top: margin, right: margin, bottom: margin, left: margin })
        .superRefine((area, context) => {
          if (area.top + area.bottom > 90) {
            context.addIssue({ code: 'custom', message: t.builder.noRoom, path: ['bottom'] })
          }
          if (area.left + area.right > 90) {
            context.addIssue({ code: 'custom', message: t.builder.noRoom, path: ['left'] })
          }
        }),
    }),
    empty: {
      ...base,
      bg_color: '#F6E9D8',
      ink_color: '#710D2B',
      text_area: { top: 20, right: 25, bottom: 23, left: 25 },
    },
    values: (record) => {
      const { bg_color, ink_color, text_area } = record as CardStyle
      return { ...basics(record), bg_color, ink_color, text_area }
    },
    input: (values) => values,
    sections: [
      { title: t.products.basics, fields: names },
      {
        title: t.builder.colors,
        hint: t.builder.colorsHint,
        fields: [
          { type: 'color', name: 'bg_color', label: t.builder.background },
          { type: 'color', name: 'ink_color', label: t.builder.ink },
        ],
      },
      {
        title: t.builder.textArea,
        hint: t.builder.textAreaHint,
        fields: (['top', 'bottom', 'right', 'left'] as const).map((side) => ({
          type: 'number' as const,
          name: `text_area.${side}`,
          label: t.builder[side],
          min: 0,
          max: 90,
        })),
      },
      { title: t.builder.state, fields: [visible] },
    ],
    collections: [
      { name: 'preview', min: [640, 640], builtIn: own(assetIds.cards, cardPreviewImage) },
      { name: 'paper', min: [320, 320], builtIn: own(assetIds.cards, cardPaperImage) },
    ],
  },
}
