/*
 * What the home page and the inner pages take from the API (GET /home and /pages/{key}). Without an answer the
 * site shows what it is built with. An answer is believed as it is: a text it leaves null is not drawn, and a
 * section it leaves out is hidden.
 */
import { HERO_OCCASIONS, heroCard, isHeroOccasion, type HeroOccasion } from '../data/heroOccasions'
import type { Bi } from '../data/catalog'
import { ar } from '../i18n/dictionaries/ar'
import { en } from '../i18n/dictionaries/en'
import { DEFAULT_RATES } from '../lib/cart'
import { fillPlaceholders } from '../lib/placeholders'
import { address, both, object, text } from './read'

export type PageName = 'home' | 'catalog' | 'builder' | 'about' | 'contact'

export interface Variant {
  url: string
  width: number
  height: number
}

/** An uploaded picture. Where there is none, the component keeps its built-in one. */
export interface Picture extends Variant {
  alt: Bi | null
  variants: Variant[]
}

export interface Item {
  title: Bi | null
  text: Bi | null
  image: Picture | null
}

export interface Section {
  key: string
  eyebrow: Bi | null
  title: Bi | null
  body: Bi | null
  cta: Bi | null
  image: Picture | null
  mobileImage: Picture | null
  items: Item[]
}

export interface Scene {
  slug: HeroOccasion
  label: Bi
  message: Bi
  alt: Bi
  x: number
  y: number
  rotate: number
  /** Null: the colour of the stylesheet. */
  tint: string | null
  art: Picture | null
  icon: Picture | null
}

export interface Note {
  occasion: string
  to: Bi
  text: Bi
  from: Bi
}

export interface Home {
  sections: Section[]
  scenes: Scene[]
  notes: Note[]
}

export interface Page {
  title: Bi | null
  lead: Bi | null
  description: Bi | null
  sections: Section[]
}

/** The scene colours the first content carries: the stylesheet already draws these. */
const SEEDED_TINTS: Record<HeroOccasion, string> = {
  birthday: '#F5D6DB',
  'thank-you': '#E0E8D8',
  congratulations: '#F1E0C5',
}

type Dictionary = typeof ar
/** The dictionaries in both languages, with the amount they carry as a placeholder filled in. */
const bi = (pick: (t: Dictionary) => string): Bi =>
  fillPlaceholders({ ar: pick(ar), en: pick(en) }, DEFAULT_RATES.freeFrom) as Bi

const item = (textOf: (t: Dictionary) => string, titleOf?: (t: Dictionary) => string): Item => ({
  title: titleOf ? bi(titleOf) : null,
  text: bi(textOf),
  image: null,
})

function section(key: string, words: Partial<Section> = {}): Section {
  return {
    key,
    eyebrow: null,
    title: null,
    body: null,
    cta: null,
    image: null,
    mobileImage: null,
    items: [],
    ...words,
  }
}

export function builtInHome(): Home {
  return {
    sections: [
      section('hero', {
        title: bi((t) => t.hero.heading),
        body: bi((t) => t.hero.description),
        items: [item((t) => t.hero.sides.curate), item((t) => t.hero.sides.message)],
      }),
      section('marquee', { items: ar.home.marquee.map((_, i) => item((t) => t.home.marquee[i])) }),
      section('steps', {
        eyebrow: bi((t) => t.home.stepsEyebrow),
        title: bi((t) => t.home.stepsTitle),
        items: ar.home.steps.map((_, i) =>
          item(
            (t) => t.home.steps[i].text,
            (t) => t.home.steps[i].title,
          ),
        ),
      }),
      section('featured', {
        eyebrow: bi((t) => t.home.featuredEyebrow),
        title: bi((t) => t.home.featuredTitle),
        cta: bi((t) => t.home.viewAll),
      }),
      section('notes', {
        eyebrow: bi((t) => t.home.note.eyebrow),
        title: bi((t) => t.home.note.title),
        body: bi((t) => t.home.note.lead),
        cta: bi((t) => t.home.note.start),
      }),
      section('atelier', {
        eyebrow: bi((t) => t.home.atelierEyebrow),
        title: bi((t) => t.home.atelierTitle),
        body: bi((t) => t.home.atelierBody),
        cta: bi((t) => t.home.atelierCta),
      }),
      section('occasions', {
        title: bi((t) => t.home.occasionsTitle),
        body: bi((t) => t.home.occasionsLead),
      }),
      section('type_band'),
      section('brand', {
        eyebrow: bi((t) => t.home.brandEyebrow),
        title: bi((t) => t.home.brandTitle),
        body: bi((t) => t.home.brandBody),
        cta: bi((t) => t.nav.contact),
      }),
    ],
    scenes: HERO_OCCASIONS.map((slug) => ({
      slug,
      label: bi((t) => t.hero.occasions[slug].label),
      message: bi((t) => t.hero.occasions[slug].message),
      alt: bi((t) => t.hero.occasions[slug].alt),
      ...heroCard[slug],
      tint: null,
      art: null,
      icon: null,
    })),
    notes: (Object.keys(ar.home.note.sets) as (keyof Dictionary['home']['note']['sets'])[]).flatMap(
      (occasion) =>
        ar.home.note.sets[occasion].map((_, i) => ({
          occasion,
          to: bi((t) => t.home.note.sets[occasion][i].to),
          text: bi((t) => t.home.note.sets[occasion][i].text),
          from: bi((t) => t.home.note.sets[occasion][i].from),
        })),
    ),
  }
}

export function builtInPage(name: PageName): Page {
  const plain = (title: Page['title'], lead: Bi | null, sections: Section[]): Page => ({
    title,
    lead,
    description: null,
    sections,
  })
  switch (name) {
    case 'home':
      return plain(
        bi((t) => t.home.title),
        null,
        [],
      )
    case 'catalog':
      return plain(
        bi((t) => t.catalog.title),
        bi((t) => t.catalog.lead),
        [section('hero')],
      )
    case 'builder':
      return plain(
        bi((t) => t.build.title),
        null,
        [],
      )
    case 'about':
      return plain(
        bi((t) => t.about.title),
        null,
        [
          section('story', { items: ar.about.story.map((_, i) => item((t) => t.about.story[i])) }),
          section('values', {
            items: ar.about.values.map((_, i) =>
              item(
                (t) => t.about.values[i].text,
                (t) => t.about.values[i].title,
              ),
            ),
          }),
        ],
      )
    case 'contact':
      return plain(
        bi((t) => t.contact.title),
        bi((t) => t.contact.lead),
        [section('intro')],
      )
  }
}

function variant(value: unknown): Variant[] {
  const row = object(value)
  const url = address(row.url)
  const width = Number(row.width)
  const height = Number(row.height)
  return url && width > 0 && height > 0 ? [{ url, width, height }] : []
}

function picture(value: unknown): Picture | null {
  const [main] = variant(value)
  if (!main) return null
  const { alt, variants } = object(value)
  const sizes = Array.isArray(variants) ? variants.flatMap(variant) : []
  return { ...main, alt: both(alt), variants: sizes.length ? sizes : [main] }
}

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

function readSection(value: unknown): Section[] {
  const row = object(value)
  const key = text(row.key)
  if (!key) return []
  return [
    {
      key,
      eyebrow: both(row.eyebrow),
      title: both(row.title),
      body: both(row.body),
      cta: both(row.cta_label),
      image: picture(list(row.images)[0]),
      mobileImage: picture(row.mobile_image),
      items: list(row.items).map((entry) => {
        const each = object(entry)
        return { title: both(each.title), text: both(each.text), image: picture(each.image) }
      }),
    },
  ]
}

/** All three scenes or none of them: the hero is drawn for exactly these. */
function readScenes(value: unknown): Scene[] | null {
  const scenes = list(value).flatMap((entry): Scene[] => {
    const row = object(entry)
    const slug = row.slug
    const label = both(row.label)
    const message = both(row.message)
    const alt = both(row.alt)
    if (!isHeroOccasion(slug) || !label || !message || !alt) return []
    const fallback = heroCard[slug]
    const number = (field: unknown, other: number) => (typeof field === 'number' ? field : other)
    const tint = text(row.tint_color)
    return [
      {
        slug,
        label,
        message,
        alt,
        x: number(row.card_x, fallback.x),
        y: number(row.card_y, fallback.y),
        rotate: number(row.card_rotate, fallback.rotate),
        tint:
          /^#[0-9a-f]{6}$/i.test(tint) && tint.toUpperCase() !== SEEDED_TINTS[slug] ? tint : null,
        art: picture(row.art),
        icon: picture(row.icon),
      },
    ]
  })
  return new Set(scenes.map((scene) => scene.slug)).size === HERO_OCCASIONS.length &&
    scenes.length === HERO_OCCASIONS.length
    ? scenes
    : null
}

export function readHome(data: unknown): Home {
  const base = builtInHome()
  const home = object(data)
  if (!Array.isArray(home.sections)) return base
  return {
    sections: home.sections.flatMap(readSection),
    scenes: readScenes(home.hero_scenes) ?? base.scenes,
    notes: Array.isArray(home.card_notes)
      ? home.card_notes.flatMap((entry) => {
          const row = object(entry)
          const occasion = text(row.occasion)
          const to = both(row.recipient)
          const body = both(row.body)
          const from = both(row.sender)
          return occasion && to && body && from ? [{ occasion, to, text: body, from }] : []
        })
      : base.notes,
  }
}

export function readPage(name: PageName, data: unknown): Page {
  const page = object(data)
  if (!Array.isArray(page.sections)) return builtInPage(name)
  return {
    title: both(page.title),
    lead: both(page.lead),
    description: both(page.seo_description),
    sections: page.sections.flatMap(readSection),
  }
}
