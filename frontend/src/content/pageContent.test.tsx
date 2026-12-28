import { act, render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { queryClient } from '../app/queryClient'
import { routes } from '../app/routes'
import { fillPlaceholders, formatAmount } from '../lib/placeholders'
import { builtInHome, readHome, readPage } from './pageContent'

const bi = (words: string) => ({ ar: `ع ${words}`, en: words })
const section = (key: string, words: object = {}) => ({
  key,
  eyebrow: null,
  title: null,
  body: null,
  cta_label: null,
  images: [],
  mobile_image: null,
  items: [],
  ...words,
})
const phrase = (words: string) => ({ title: null, text: bi(words), image: null })
const note = {
  occasion: 'birthday',
  recipient: bi('To Noor'),
  body: bi('Hello'),
  sender: bi('Sam'),
}

/** What the site remembers from the API, so it shows at once. */
const remember = (name: string, data: unknown) =>
  localStorage.setItem(`aura.${name}.v1`, JSON.stringify(data))
const home = (sections: object[], more: object = {}) =>
  remember('home', { sections, hero_scenes: [], card_notes: [note], ...more })
const site = (more: object) => remember('site', { settings: {}, ...more })
const titles = (...keys: string[]) =>
  Object.fromEntries(['home', 'catalog', 'builder', ...keys].map((key) => [key, bi(key)]))
const open = (path: string) =>
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
const main = () => screen.getByRole('main')

describe('the free delivery amount', () => {
  it('is written as the dictionaries write it, everywhere it is named', () => {
    expect(formatAmount(500)).toBe('500 ₪')
    expect(formatAmount(1200.5)).toBe('1,200.5 ₪')
    const filled = fillPlaceholders(
      { a: [{ en: 'From {free_delivery}, yes {free_delivery}' }], b: 'plain' },
      750,
    )
    expect(filled).toEqual({ a: [{ en: 'From 750 ₪, yes 750 ₪' }], b: 'plain' })
  })

  it('fills headings, buttons, items, notes and page texts from the settings', async () => {
    site({ settings: { free_delivery_threshold_agorot: 75000 } })
    home([
      section('steps', { title: bi('Over {free_delivery}') }),
      section('featured', { cta_label: bi('Cta {free_delivery}') }),
      section('notes', { body: bi('Body {free_delivery}') }),
    ])
    open('/en')

    expect(await screen.findByRole('heading', { name: 'Over 750 ₪' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Cta 750 ₪' })).toBeInTheDocument()
    expect(screen.getByText('Body 750 ₪')).toBeInTheDocument()
    expect(main().textContent).not.toContain('{')
  })
})

describe('reading the answers', () => {
  it('keeps the built-in content for an answer of the wrong shape', () => {
    expect(readHome({ message: 'no' })).toEqual(builtInHome())
    expect(readPage('about', undefined).sections.map((s) => s.key)).toEqual(['story', 'values'])
  })

  it('believes an empty text and a missing section', () => {
    const read = readHome({ sections: [section('hero')], card_notes: [] })
    expect(read.sections).toHaveLength(1)
    expect(read.sections[0].title).toBeNull()
    expect(read.notes).toEqual([])
    // Three scenes or the built-in ones.
    expect(read.scenes).toEqual(builtInHome().scenes)
  })
})

describe('the home page from the admin panel', () => {
  it('draws only the sections given, in their order, without the empty texts', async () => {
    home([section('occasions', { title: bi('Second') }), section('steps', { title: bi('First') })])
    open('/en')

    const headings = await screen.findAllByRole('heading', { level: 2 })
    expect(headings.slice(0, 2).map((h) => h.textContent)).toEqual(['Second', 'First'])
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it.each([
    ['a changed one', [section('hero', { title: bi('New') })], 'New'],
    ['its removal', [], null],
  ])('keeps the hero it drew when the answer brings %s', async (_, changed, next) => {
    const marquee = (words: string) => section('marquee', { items: [phrase(words)] })
    home([section('hero', { title: bi('Old') }), marquee('Before')])
    const first = open('/en')
    await screen.findByRole('heading', { level: 1, name: 'Old' })

    const answer = { sections: [...changed, marquee('After')], hero_scenes: [], card_notes: [] }
    act(() => void queryClient.setQueryData(['home'], answer))

    // The rest of the page follows the answer at once.
    await screen.findAllByText('After')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Old')

    // The next time the page is opened it has the new content.
    first.unmount()
    open('/en')
    await screen.findAllByText('After')
    expect(screen.queryByRole('heading', { level: 1 })?.textContent ?? null).toBe(next)
  })

  it.each([
    [1, 32],
    [8, 16],
  ])('repeats %i phrases until the track is filled', async (count, drawn) => {
    const phrases = Array.from({ length: count }, (_, i) => phrase(`Phrase ${i}`))
    home([section('marquee', { items: phrases })])
    open('/en')

    await screen.findAllByText('Phrase 0')
    expect(document.querySelectorAll('.animate-marquee > span')).toHaveLength(drawn)
  })

  it.each([
    ['after the featured boxes', ['featured', 'notes'], 1],
    ['on their own', ['notes', 'featured'], 2],
  ])('draws the note cards %s', async (_, order, bands) => {
    home(order.map((key) => section(key, { title: bi(key) })))
    open('/en')

    await screen.findByRole('heading', { name: 'notes' })
    expect(document.querySelectorAll('section.py-16')).toHaveLength(bands)
  })

  it('hides the buttons that lead to a hidden page', async () => {
    site({ page_titles: titles() })
    home([
      section('atelier', { cta_label: bi('To about') }),
      section('brand', { cta_label: bi('To contact') }),
    ])
    open('/en')

    await screen.findByRole('main')
    expect(within(main()).queryByRole('link', { name: 'To about' })).not.toBeInTheDocument()
    expect(within(main()).queryByRole('link', { name: 'To contact' })).not.toBeInTheDocument()
  })
})

describe('the inner pages', () => {
  it.each(['about', 'contact'])('answers not found for a hidden %s page', async (name) => {
    site({ page_titles: titles() })
    open(`/en/${name}`)

    expect(
      await screen.findByRole('heading', { name: "This page isn't wrapped yet." }),
    ).toBeInTheDocument()
  })

  it.each([
    [1, 0],
    [6, 1],
  ])('draws a story of %i paragraphs', async (count, ribbons) => {
    const items = Array.from({ length: count }, (_, i) => phrase(`Paragraph ${i}`))
    remember('pages-about', {
      title: bi('Us'),
      sections: [section('story', { title: bi('Story'), items })],
    })
    open('/en/about')

    await screen.findByRole('heading', { name: 'Us' })
    expect(screen.getAllByText(/^Paragraph /)).toHaveLength(count)
    expect(main().querySelectorAll('.lg\\:col-span-5 svg')).toHaveLength(ribbons)
  })

  it('keeps the title when the story is hidden, and describes an uploaded picture', async () => {
    remember('pages-about', { title: bi('Us'), sections: [] })
    remember('pages-contact', {
      title: bi('Write'),
      sections: [
        section('intro', {
          title: bi('Envelope'),
          images: [{ url: 'http://media.test/a.webp', width: 10, height: 10, alt: null }],
        }),
      ],
    })
    open('/en/about')
    expect(await screen.findByRole('heading', { level: 1, name: 'Us' })).toBeInTheDocument()

    open('/en/contact')
    expect(await screen.findByRole('img', { name: 'Envelope' })).toHaveAttribute(
      'src',
      'http://media.test/a.webp',
    )
  })

  it('mirrors only the built-in catalog picture', async () => {
    const picture = { url: 'http://media.test/w.webp', width: 1440, height: 720, alt: null }
    remember('pages-catalog', {
      title: bi('Boxes'),
      sections: [section('hero', { images: [picture], mobile_image: picture })],
    })
    open('/en/gift-boxes')

    const image = await screen.findByRole('img', { name: 'Boxes' })
    expect(image).not.toHaveClass('ltr:lg:-scale-x-100')
  })
})
