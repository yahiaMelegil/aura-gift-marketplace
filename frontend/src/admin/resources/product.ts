import { z } from 'zod'
import type { Product, ProductInput, Role } from '../api/types'
import { t } from '../i18n'
import { slugRule, words } from './rules'
import type { SectionSpec } from './types'

/* A ready-made box, described. The rules repeat the server's (SaveProductRequest). */
const empty = { ar: '', en: '' }

/** Both languages or neither. */
const optional = (max: number) => {
  const text = z.string().trim().max(max, t.form.tooLong(max))
  return z.object({ ar: text, en: text }).superRefine((value, context) => {
    if (!value.ar === !value.en) return
    context.addIssue({ code: 'custom', message: t.form.required, path: [value.ar ? 'en' : 'ar'] })
  })
}

export const productSchema = z.object({
  slug: slugRule,
  name: words(80),
  description: words(500),
  price_agorot: z
    .number({ error: t.settings.badAmount })
    .int()
    .min(0)
    .max(100_000_000, t.settings.badAmount),
  badge: optional(30),
  brand: optional(40),
  contents: z.array(words(80)).max(30),
  is_available: z.boolean(),
  // Checkboxes of one name: an array of the checked values, which arrive as text.
  occasion_ids: z.array(z.string()),
  is_visible: z.boolean(),
})

export type ProductForm = z.infer<typeof productSchema>

export const productRoles: Role[] = ['admin']
export const productListRoles: Role[] = ['admin', 'staff']

export const newProduct: ProductForm = {
  slug: '',
  name: empty,
  description: empty,
  price_agorot: Number.NaN,
  badge: empty,
  brand: empty,
  contents: [],
  is_available: true,
  occasion_ids: [],
  is_visible: true,
}

export const productValues = (product: Product): ProductForm => ({
  slug: product.slug,
  name: product.name,
  description: product.description,
  price_agorot: product.price_agorot,
  badge: product.badge ?? empty,
  brand: product.brand ?? empty,
  contents: product.contents,
  is_available: product.is_available,
  occasion_ids: product.occasion_ids.map(String),
  is_visible: product.is_visible,
})

export const productInput = (values: ProductForm): ProductInput => ({
  ...values,
  badge: values.badge.ar ? values.badge : null,
  brand: values.brand.ar ? values.brand : null,
  occasion_ids: values.occasion_ids.map(Number),
})

export const basicSections: SectionSpec[] = [
  {
    title: t.products.basics,
    fields: [
      { type: 'bilingual', name: 'name', label: t.records.name },
      { type: 'bilingual', name: 'description', label: t.products.description, multiline: true },
      { type: 'money', name: 'price_agorot', label: t.products.price },
      {
        type: 'text',
        name: 'slug',
        label: t.records.slug,
        ltr: true,
        setOnce: true,
        hint: t.records.slugHint,
      },
      {
        type: 'bilingual',
        name: 'badge',
        label: t.products.badge,
        optional: true,
        hint: t.products.badgeHint,
      },
      { type: 'bilingual', name: 'brand', label: t.products.brand, optional: true },
    ],
  },
]

/** A featured box stays visible: the server refuses anything else. */
export const stateSections = (featured: boolean): SectionSpec[] => [
  {
    title: t.products.state,
    fields: [
      { type: 'checkbox', name: 'is_available', label: t.products.isAvailable },
      {
        type: 'checkbox',
        name: 'is_visible',
        label: t.products.isVisible,
        locked: featured,
        hint: featured ? t.products.locked : undefined,
      },
    ],
  },
]
