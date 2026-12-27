// Writes pages.json from the frontend as it is today, so the first content of the panel is the site's own words.
// Run from the repository root (docs/backend-design.md, section 8):
//   docker run --rm -u "$(id -u):$(id -g)" -v "$PWD":/repo node:24-alpine node /repo/backend/database/data/generate.mjs
// frontend/src/content/seed.test.ts compares pages.json with the dictionaries on every pull request.
import { readFileSync, writeFileSync } from 'node:fs'
import { ar } from '../../../frontend/src/i18n/dictionaries/ar.ts'
import { en } from '../../../frontend/src/i18n/dictionaries/en.ts'
import { HERO_OCCASIONS, heroCard } from '../../../frontend/src/data/heroOccasions.ts'

const both = (read) => ({ ar: read(ar), en: read(en) })
/** The one placeholder: the free delivery amount comes from the settings, not from the sentence. */
const amount = (text) => text.replace('500 ₪', '{free_delivery}')

const item = ({ title = null, text }) => ({ title, text })
const list = (read, make) => read(ar).map((_, index) => make(index))
const section = (key, fields = {}) => ({
  key,
  eyebrow: null,
  title: null,
  body: null,
  cta_label: null,
  items: [],
  ...fields,
})
const page = (key, title, fields = {}) => ({
  key,
  title,
  lead: null,
  seo_title: title,
  is_visible: true,
  sections: [],
  ...fields,
})

const home = page(
  'home',
  both((t) => t.home.title),
  {
    sections: [
      section('hero', {
        title: both((t) => t.hero.heading),
        body: both((t) => t.hero.description),
        items: ['curate', 'message'].map((side) => item({ text: both((t) => t.hero.sides[side]) })),
      }),
      section('marquee', {
        items: list(
          (t) => t.home.marquee,
          (i) => item({ text: both((t) => amount(t.home.marquee[i])) }),
        ),
      }),
      section('steps', {
        eyebrow: both((t) => t.home.stepsEyebrow),
        title: both((t) => t.home.stepsTitle),
        items: list(
          (t) => t.home.steps,
          (i) =>
            item({
              title: both((t) => t.home.steps[i].title),
              text: both((t) => t.home.steps[i].text),
            }),
        ),
      }),
      section('featured', {
        eyebrow: both((t) => t.home.featuredEyebrow),
        title: both((t) => t.home.featuredTitle),
        cta_label: both((t) => t.home.viewAll),
      }),
      section('notes', {
        eyebrow: both((t) => t.home.note.eyebrow),
        title: both((t) => t.home.note.title),
        body: both((t) => t.home.note.lead),
        cta_label: both((t) => t.home.note.start),
      }),
      section('atelier', {
        eyebrow: both((t) => t.home.atelierEyebrow),
        title: both((t) => t.home.atelierTitle),
        body: both((t) => t.home.atelierBody),
        cta_label: both((t) => t.home.atelierCta),
      }),
      section('occasions', {
        title: both((t) => t.home.occasionsTitle),
        body: both((t) => t.home.occasionsLead),
      }),
      section('type_band'),
      section('brand', {
        eyebrow: both((t) => t.home.brandEyebrow),
        title: both((t) => t.home.brandTitle),
        body: both((t) => t.home.brandBody),
        cta_label: both((t) => t.nav.contact),
      }),
    ],
  },
)

const about = page(
  'about',
  both((t) => t.about.title),
  {
    seo_title: both((t) => t.about.pageTitle),
    sections: [
      section('story', {
        items: list(
          (t) => t.about.story,
          (i) => item({ text: both((t) => t.about.story[i]) }),
        ),
      }),
      section('values', {
        items: list(
          (t) => t.about.values,
          (i) =>
            item({
              title: both((t) => t.about.values[i].title),
              text: both((t) => t.about.values[i].text),
            }),
        ),
      }),
    ],
  },
)

const pages = [
  home,
  page(
    'catalog',
    both((t) => t.catalog.title),
    { lead: both((t) => t.catalog.lead), sections: [section('hero')] },
  ),
  page(
    'builder',
    both((t) => t.build.title),
    { seo_title: both((t) => t.build.pageTitle) },
  ),
  about,
  page(
    'contact',
    both((t) => t.contact.title),
    {
      lead: both((t) => t.contact.lead),
      seo_title: both((t) => t.contact.pageTitle),
      sections: [section('intro')],
    },
  ),
  // No text or screen for these yet: hidden, with plain titles (owner, 2026-12-27).
  page('privacy', { ar: 'سياسة الخصوصية', en: 'Privacy policy' }, { is_visible: false }),
  page('terms', { ar: 'الشروط والأحكام', en: 'Terms and conditions' }, { is_visible: false }),
  page('returns', { ar: 'سياسة الإرجاع', en: 'Returns policy' }, { is_visible: false }),
]

// The tint of each scene, from the stylesheet (HSL there, hex in the panel).
const css = readFileSync(new URL('../../../frontend/src/styles/scenes.css', import.meta.url), 'utf8')
function hex(hsl) {
  const [h, s, l] = hsl.match(/[\d.]+/g).map(Number)
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const channel = (n) => {
    const k = (n + h / 30) % 12
    const value = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`.toUpperCase()
}
function tint(scene) {
  const value = new RegExp(`data-occasion='${scene}'\\] \\{\\s*--tint: ([^;]+);`).exec(css)[1]
  const variable = /^var\((--[\w-]+)\)$/.exec(value)
  return hex(variable ? new RegExp(`${variable[1]}: ([^;]+);`).exec(css)[1] : value)
}

const OCCASION = { birthday: 'birthdays', 'thank-you': 'thank-you', congratulations: null }
const hero_scenes = HERO_OCCASIONS.map((slug) => ({
  slug,
  label: both((t) => t.hero.occasions[slug].label),
  message: both((t) => t.hero.occasions[slug].message),
  alt: both((t) => t.hero.occasions[slug].alt),
  occasion: OCCASION[slug],
  card_x: heroCard[slug].x,
  card_y: heroCard[slug].y,
  card_rotate: heroCard[slug].rotate,
  tint_color: tint(slug),
}))

const card_notes = Object.keys(ar.home.note.sets).flatMap((occasion) =>
  ar.home.note.sets[occasion].map((_, index) => {
    const note = (field) => both((t) => t.home.note.sets[occasion][index][field])
    return { occasion, recipient: note('to'), body: note('text'), sender: note('from') }
  }),
)

writeFileSync(
  new URL('./pages.json', import.meta.url),
  `${JSON.stringify({ pages, hero_scenes, card_notes }, null, 2)}\n`,
)
