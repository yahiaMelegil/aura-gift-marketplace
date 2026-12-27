/* The builder reading GET /builder: what is shown, the slots rule and what a hidden option does. */
import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../app/routes'
import { builtInBuilder, readBuilder } from '../content/builderContent'
import { BUILDER_KEY, emptyDraft, fitDraft } from '../lib/builder'

const name = (en: string) => ({ ar: `ع ${en}`, en })
const picture = (file: string, width: number) => ({
  url: `http://api.test/media/${file}`,
  variants: [{ url: `http://api.test/media/${file}`, width }],
})
const box = (slug: string, capacity: number) => ({
  id: 1,
  slug,
  name: name(slug),
  price_agorot: 4000,
  capacity,
  image: null,
})
const piece = (slug: string, slots: number, extra: object = {}) => ({
  id: 2,
  slug,
  name: name(slug),
  price_agorot: 1000,
  slots,
  is_available: true,
  image: null,
  ...extra,
})
const card = {
  id: 3,
  slug: 'cream',
  name: name('Cream'),
  price_agorot: 0,
  bg_color: '#F6E9D8',
  ink_color: '#710D2B',
  text_area: { top: 20, right: 25, bottom: 23, left: 25 },
  paper: null,
  preview: null,
}
const answer = {
  packagings: [box('plum-petite', 4), box('new-box', 6)],
  items: [
    piece('tea', 1),
    piece('hamper', 3),
    piece('oud', 1, { is_available: false }),
    piece('new-piece', 1, { image: picture('new.webp', 480) }),
  ],
  card_styles: [card],
}

const serve = (data: unknown) =>
  vi
    .mocked(fetch)
    .mockImplementation((url) =>
      Promise.resolve(
        new Response(JSON.stringify({ data: String(url).endsWith('/builder') ? data : [] })),
      ),
    )

const renderBuilder = async () => {
  render(
    <RouterProvider
      router={createMemoryRouter(routes, { initialEntries: ['/en/build-your-box'] })}
    />,
  )
  await screen.findByRole('complementary')
}

describe('builder options from the API', () => {
  const catalog = readBuilder(answer)

  it('keeps the built-in options for a missing or broken answer', () => {
    expect(readBuilder(undefined)).toEqual(builtInBuilder)
    expect(readBuilder({ packagings: [], card_styles: [] }).packagings).toBe(
      builtInBuilder.packagings,
    )
  })

  it('uses the uploaded picture, the site’s own, or none', () => {
    expect(catalog.items.map((item) => item.image)).toEqual([
      '/images/builder/products/rose-tea.webp',
      '',
      '/images/builder/products/oud-perfume.webp',
      'http://api.test/media/new.webp',
    ])
    expect(catalog.packagings[1].image).toBe('')
  })

  it('leaves out what is hidden or sold out, and says so', () => {
    const stored = {
      ...emptyDraft(),
      step: 3,
      pkgId: 'plum-petite',
      quantities: { tea: 2, oud: 1, dates: 1 },
      order: ['tea', 'oud', 'dates', 'tea'],
    }
    const { draft, dropped } = fitDraft(stored, catalog)
    expect(dropped).toBe(true)
    expect(draft).toMatchObject({ step: 1, quantities: { tea: 2 }, order: ['tea', 'tea'] })
    expect(stored.order).toHaveLength(4)
    expect(fitDraft({ ...stored, pkgId: 'burgundy-rigid' }, catalog).draft).toMatchObject({
      pkgId: null,
      step: 0,
    })
  })
})

describe('the builder page with an API answer', { timeout: 20_000 }, () => {
  beforeEach(() => {
    localStorage.clear()
    serve(answer)
  })

  it('keeps the buyer’s draft when the answer arrives and is remembered', async () => {
    const draft = JSON.stringify({ ...emptyDraft(), pkgId: 'plum-petite', to: 'Lina' })
    localStorage.setItem(BUILDER_KEY, draft)
    await renderBuilder()
    await screen.findByRole('radio', { name: /new-box/ })

    expect(localStorage.getItem(BUILDER_KEY)).toBe(draft)
  })
})
