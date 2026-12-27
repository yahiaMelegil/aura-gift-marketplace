/*
 * The backend's first content (backend/database/data/pages.json) is the site's own words. This compares them on
 * every pull request. It is skipped where the backend folder is not there (dnode mounts `frontend/` alone).
 */
import { describe, expect, it } from 'vitest'
import { HERO_OCCASIONS, heroCard } from '../data/heroOccasions'
import { ar } from '../i18n/dictionaries/ar'
import { en } from '../i18n/dictionaries/en'

type Bi = { ar: string; en: string }
interface Section {
  key: string
  eyebrow: Bi | null
  title: Bi | null
  body: Bi | null
  cta_label: Bi | null
  items: { title: Bi | null; text: Bi }[]
}
interface Seed {
  pages: { key: string; title: Bi; lead: Bi | null; seo_title: Bi; sections: Section[] }[]
  hero_scenes: Record<string, unknown>[]
  card_notes: { occasion: string; recipient: Bi; body: Bi; sender: Bi }[]
}

const files = import.meta.glob<{ default: Seed }>('../../../backend/database/data/pages.json', {
  eager: true,
})
const seed = Object.values(files)[0]?.default

describe.skipIf(!seed)('the backend’s first content', () => {
  const page = (key: string) => seed.pages.find((entry) => entry.key === key)!
  const section = (pageKey: string, key: string) =>
    page(pageKey).sections.find((entry) => entry.key === key)!

  it.each([
    ['ar', ar],
    ['en', en],
  ] as const)('says what the site says in %s', (lang, t) => {
    const read = (value: Bi | null) => value?.[lang]
    const words = (pageKey: string, key: string) => {
      const { eyebrow, title, body, cta_label, items } = section(pageKey, key)
      return [
        ...[eyebrow, title, body, cta_label].map(read),
        items.map((item) => [read(item.title), read(item.text)]),
      ]
    }
    const none = undefined

    expect(words('home', 'hero')).toEqual([
      none,
      t.hero.heading,
      t.hero.description,
      none,
      [t.hero.sides.curate, t.hero.sides.message].map((text) => [none, text]),
    ])
    expect(
      section('home', 'marquee').items.map((item) =>
        item.text[lang].replace('{free_delivery}', '500 ₪'),
      ),
    ).toEqual(t.home.marquee)
    expect(words('home', 'steps')).toEqual([
      t.home.stepsEyebrow,
      t.home.stepsTitle,
      none,
      none,
      t.home.steps.map((step) => [step.title, step.text]),
    ])
    expect(words('home', 'featured').slice(0, 4)).toEqual([
      t.home.featuredEyebrow,
      t.home.featuredTitle,
      none,
      t.home.viewAll,
    ])
    const { note } = t.home
    expect(words('home', 'notes').slice(0, 4)).toEqual([
      note.eyebrow,
      note.title,
      note.lead,
      note.start,
    ])
    expect(words('home', 'atelier').slice(0, 4)).toEqual([
      t.home.atelierEyebrow,
      t.home.atelierTitle,
      t.home.atelierBody,
      t.home.atelierCta,
    ])
    expect(words('home', 'occasions').slice(0, 4)).toEqual([
      none,
      t.home.occasionsTitle,
      t.home.occasionsLead,
      none,
    ])
    expect(words('home', 'brand').slice(0, 4)).toEqual([
      t.home.brandEyebrow,
      t.home.brandTitle,
      t.home.brandBody,
      t.nav.contact,
    ])
    expect(section('about', 'story').items.map((item) => item.text[lang])).toEqual(t.about.story)
    expect(words('about', 'values')[4]).toEqual(t.about.values.map((v) => [v.title, v.text]))

    expect(
      ['home', 'catalog', 'builder', 'about', 'contact'].map((key) => [
        read(page(key).title),
        read(page(key).lead),
        read(page(key).seo_title),
      ]),
    ).toEqual([
      [t.home.title, none, t.home.title],
      [t.catalog.title, t.catalog.lead, t.catalog.title],
      [t.build.title, none, t.build.pageTitle],
      [t.about.title, none, t.about.pageTitle],
      [t.contact.title, t.contact.lead, t.contact.pageTitle],
    ])

    expect(seed.hero_scenes).toMatchObject(
      HERO_OCCASIONS.map((slug) => ({
        slug,
        label: { [lang]: t.hero.occasions[slug].label },
        message: { [lang]: t.hero.occasions[slug].message },
        alt: { [lang]: t.hero.occasions[slug].alt },
        card_x: heroCard[slug].x,
        card_y: heroCard[slug].y,
        card_rotate: heroCard[slug].rotate,
      })),
    )

    expect(
      seed.card_notes.map((n) => [n.occasion, n.recipient[lang], n.body[lang], n.sender[lang]]),
    ).toEqual(
      Object.entries(t.home.note.sets).flatMap(([occasion, notes]) =>
        notes.map((n) => [occasion, n.to, n.text, n.from]),
      ),
    )
  })
})
