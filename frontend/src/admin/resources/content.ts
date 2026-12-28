import { z } from 'zod'
import type { Bilingual, PageKey, Role } from '../api/types'
import { t } from '../i18n'
import { words } from './rules'

/*
 * What the screens of pages and sections draw. It repeats the server's SectionRegistry (which texts a section
 * has, its count and its pictures) and the Save*Request limits.
 */
export const contentRoles: Role[] = ['admin']
export const pagesKey = ['admin', 'pages']
export const sectionsKey = ['admin', 'sections']
export const scenesKey = ['admin', 'hero-scenes']
export const notesKey = ['admin', 'card-notes']

const HIDEABLE: PageKey[] = ['about', 'contact', 'privacy', 'terms', 'returns']
export const canHide = (key: PageKey) => HIDEABLE.includes(key)
export const hasBlocks = (key: PageKey) => ['privacy', 'terms', 'returns'].includes(key)

export interface TextSpec {
  name: 'eyebrow' | 'title' | 'body' | 'cta_label' | 'text'
  label: string
  max: number
  multiline?: boolean
}

export interface PictureSpec {
  name: string
  label: string
  min: [number, number]
  /** WebP and PNG only: the artwork is a cut-out. */
  cutOut?: boolean
  /** The site's own picture, shown until one is uploaded. */
  builtIn?: string
  hint?: string
}

export interface SectionSpecification {
  name: string
  fields: TextSpec[]
  items?: {
    title: string
    noun: string
    fields: TextSpec[]
    /** A fixed count: edit only. */
    fixed?: boolean
    images?: PictureSpec[]
  }
  images?: PictureSpec[]
  /** Where the rest of what this section shows is managed. */
  note?: { text: string; to?: string; link?: string }
}

const labels = t.content.fields
const eyebrow: TextSpec = { name: 'eyebrow', label: labels.eyebrow, max: 60 }
const title: TextSpec = { name: 'title', label: labels.title, max: 120 }
const body: TextSpec = { name: 'body', label: labels.body, max: 600, multiline: true }
const cta: TextSpec = { name: 'cta_label', label: labels.cta, max: 40 }
const itemTitle: TextSpec = { name: 'title', label: labels.title, max: 80 }
const itemText: TextSpec = { name: 'text', label: labels.text, max: 400, multiline: true }

const about = '/images/pages/about'
const names = t.content.sections
const notes = t.content.notes

const caption = (builtIn: string): PictureSpec => ({
  name: 'image',
  label: labels.picture,
  min: [640, 400],
  builtIn,
  hint: notes.uncropped,
})

export const SECTIONS: Record<string, SectionSpecification> = {
  'home.hero': {
    name: names.homeHero,
    fields: [title, body],
    items: {
      title: names.captions,
      noun: names.caption,
      fields: [itemText],
      fixed: true,
      images: [
        caption('/images/hero/aura-side-curate.webp'),
        caption('/images/hero/aura-side-message.webp'),
      ],
    },
    note: { text: notes.scenes, to: '/admin/hero-scenes', link: t.nav.heroScenes },
  },
  'home.marquee': {
    name: names.marquee,
    fields: [],
    items: { title: names.marqueeItems, noun: names.marqueeItem, fields: [itemText] },
  },
  'home.steps': {
    name: names.steps,
    fields: [eyebrow, title],
    items: { title: names.stepItems, noun: names.step, fields: [itemTitle, itemText], fixed: true },
  },
  'home.featured': {
    name: names.featured,
    fields: [eyebrow, title, cta],
    note: { text: notes.featured, to: '/admin/products', link: t.nav.products },
  },
  'home.notes': {
    name: names.notes,
    fields: [eyebrow, title, body, cta],
    note: { text: notes.notes, to: '/admin/card-notes', link: t.nav.cardNotes },
  },
  'home.atelier': {
    name: names.atelier,
    fields: [eyebrow, title, body, cta],
    images: [
      { name: 'image', label: labels.picture, min: [1024, 1024], builtIn: '/images/atelier.jpg' },
    ],
  },
  'home.occasions': {
    name: names.occasions,
    fields: [title, body],
    note: { text: notes.occasions, to: '/admin/occasions', link: t.nav.occasions },
  },
  'home.type_band': { name: names.typeBand, fields: [], note: { text: notes.typeBand } },
  'home.brand': { name: names.brand, fields: [eyebrow, title, body, cta] },
  'about.story': {
    name: names.story,
    fields: [],
    items: { title: names.storyItems, noun: names.paragraph, fields: [itemText] },
    images: [
      { name: 'image', label: labels.picture, min: [1440, 810], builtIn: `${about}/workshop.webp` },
    ],
  },
  'about.values': {
    name: names.values,
    fields: [],
    items: {
      title: names.valueItems,
      noun: names.value,
      fields: [itemTitle, itemText],
      fixed: true,
      images: ['attention', 'craft', 'calm'].map((file) => ({
        name: 'image',
        label: labels.picture,
        min: [720, 240] as [number, number],
        builtIn: `${about}/${file}.webp`,
      })),
    },
  },
  'catalog.hero': {
    name: names.catalogHero,
    fields: [],
    images: [
      {
        name: 'image',
        label: labels.widePicture,
        min: [1440, 720],
        builtIn: '/images/catalog/hero/gift-boxes-hero.webp',
        hint: notes.notMirrored,
      },
      {
        name: 'image_mobile',
        label: labels.phonePicture,
        min: [760, 398],
        builtIn: '/images/catalog/hero/gift-boxes-hero-mobile.webp',
        hint: notes.phonePicture,
      },
    ],
  },
  'contact.intro': {
    name: names.contactIntro,
    fields: [],
    images: [
      {
        name: 'image',
        label: labels.picture,
        min: [1120, 1120],
        builtIn: '/images/pages/contact/envelope.webp',
      },
    ],
  },
}

export const sectionSpec = (page: PageKey, key: string): SectionSpecification =>
  SECTIONS[`${page}.${key}`] ?? { name: key, fields: [] }

type Texts = Record<string, Bilingual>

const tooLong = (max: number) => z.string().trim().max(max, t.form.tooLong(max))

/** Both languages or neither. */
export const optionalWords = (max: number) =>
  z.object({ ar: tooLong(max), en: tooLong(max) }).superRefine((value, context) => {
    if (!value.ar === !value.en) return
    context.addIssue({ code: 'custom', message: t.form.required, path: [value.ar ? 'en' : 'ar'] })
  })

export const textValues = (fields: TextSpec[], record?: Partial<Record<string, unknown>>): Texts =>
  Object.fromEntries(
    fields.map(({ name }) => [name, (record?.[name] as Bilingual | null) ?? { ar: '', en: '' }]),
  )

/** An emptied text is sent as null. */
export const emptied = (value: Bilingual) => (value.ar || value.en ? value : null)

export const sectionSchema = (fields: TextSpec[]) =>
  z.object(Object.fromEntries(fields.map(({ name, max }) => [name, optionalWords(max)])))

/** An item's texts are all required; `is_visible` is the form's own. */
export const itemSchema = (fields: TextSpec[]) =>
  z.object({
    ...Object.fromEntries(fields.map(({ name, max }) => [name, words(max)])),
    is_visible: z.boolean(),
  })
