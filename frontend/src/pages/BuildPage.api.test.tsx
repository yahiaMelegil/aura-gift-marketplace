/* The builder reading GET /builder: what is shown, the slots rule and what a hidden option does. */
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../app/routes'
import { builtInBuilder, readBuilder } from '../content/builderContent'
import { BUILDER_KEY, emptyDraft, fitDraft, summarize, trimToCapacity } from '../lib/builder'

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
const click = (label: string | RegExp) =>
  userEvent.click(screen.getByRole('button', { name: label }))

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

  // The server's rule (App\Services\CustomBox): the sum of slots x quantity equals the capacity.
  it.each([
    [{ tea: 4 }, true],
    [{ tea: 1, hamper: 1 }, true],
    [{ hamper: 1 }, false],
    [{ tea: 2, hamper: 1 }, false],
    [{ tea: 3 }, false],
  ])('fills a box of 4 slots with %o: %s', (quantities, full) => {
    const draft = { ...emptyDraft(), pkgId: 'plum-petite', quantities }
    expect(summarize(draft, catalog).full).toBe(full)
  })

  it('takes out whole pieces, the last added first', () => {
    expect(trimToCapacity(['tea', 'hamper', 'tea'], 3, catalog)).toMatchObject({
      order: ['tea'],
      removed: { hamper: 1, tea: 1 },
    })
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

  it('shows only the listed options, counts slots and blocks what does not fit', async () => {
    await renderBuilder()
    await userEvent.click(await screen.findByRole('radio', { name: /new-box/ }))
    expect(screen.queryByRole('radio', { name: /The Burgundy/ })).not.toBeInTheDocument()
    await click('Choose contents')

    expect(screen.queryByText('Almond-stuffed dates')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Unavailable: oud' })).toBeDisabled()
    await click('Add: hamper')
    expect(screen.getAllByText('3 of 6 pieces').length).toBeGreaterThan(0)
    await click('Add: tea')
    // Two slots are left: a second hamper takes three.
    const hampers = screen.getByRole('group', { name: 'Quantity: hamper' })
    expect(within(hampers).getByRole('button', { name: 'Increase: hamper' })).toBeDisabled()
    await click('Increase: tea')
    await click('Increase: tea')
    expect(screen.getByRole('button', { name: 'Write the card' })).toBeEnabled()
  })

  it('keeps the buyer’s draft when the answer arrives and is remembered', async () => {
    const draft = JSON.stringify({ ...emptyDraft(), pkgId: 'plum-petite', to: 'Lina' })
    localStorage.setItem(BUILDER_KEY, draft)
    await renderBuilder()
    await screen.findByRole('radio', { name: /new-box/ })

    expect(localStorage.getItem(BUILDER_KEY)).toBe(draft)
  })

  it('tells the buyer when a saved choice is gone', async () => {
    localStorage.setItem(
      BUILDER_KEY,
      JSON.stringify({ ...emptyDraft(), step: 1, pkgId: 'burgundy-rigid' }),
    )
    await renderBuilder()

    const dialog = await screen.findByRole('dialog', { name: 'Your box has changed' })
    expect(dialog).toHaveTextContent('no longer available')
    await click('OK')
    expect(JSON.parse(localStorage.getItem(BUILDER_KEY)!)).toMatchObject({ pkgId: null, step: 0 })
  })
})
