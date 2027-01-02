/* A saved custom box when the admin panel hides, deletes or reprices something in it. */
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../app/routes'
import { BUILDER_KEY, type CustomBox } from '../lib/builder'
import { addToCart, loadCart } from '../lib/cart'

const name = (en: string) => ({ ar: `ع ${en}`, en })
const option = (slug: string, agorot: number, extra: object) => ({
  id: 1,
  slug,
  name: name(slug),
  price_agorot: agorot,
  ...extra,
})
const piece = (slug: string, agorot: number, extra: object = {}) =>
  option(slug, agorot, { slots: 1, is_available: true, image: null, ...extra })

/** A box of 3 slots: one oud (185) and two dates (60), with a 40 packaging and a free card: 345. */
const offered = ({ oud = 18500, items }: { oud?: number; items?: object[] } = {}) => ({
  packagings: [option('plum-petite', 4000, { capacity: 3, image: null })],
  items: items ?? [piece('oud', oud), piece('dates', 6000)],
  card_styles: [option('cream', 0, { bg_color: '#F6E9D8', ink_color: '#710D2B' })],
})

const serve = (data: unknown) =>
  vi
    .mocked(fetch)
    .mockImplementation((url) =>
      Promise.resolve(
        new Response(JSON.stringify({ data: String(url).endsWith('/builder') ? data : [] })),
      ),
    )

const configuration: CustomBox = {
  packaging: { id: 'plum-petite', name: name('Petite'), price: 40 },
  items: [
    { id: 'oud', name: name('Oud'), price: 185, qty: 1 },
    { id: 'dates', name: name('Dates'), price: 60, qty: 2 },
  ],
  card: { id: 'cream', name: name('Cream'), price: 0, to: 'Lina', from: '', message: 'Hi' },
}
const saveBox = () =>
  addToCart({ id: 'c1', name: name('My box'), price: 345, custom: true, configuration })

const renderCart = async (lang = 'en') => {
  render(
    <RouterProvider router={createMemoryRouter(routes, { initialEntries: [`/${lang}/cart`] })} />,
  )
  await screen.findByRole('heading', { level: 1 })
}
const saved = () => loadCart()[0].configuration as CustomBox
const summary = () => screen.getByRole('complementary', { name: 'Order summary' })

describe('cart boxes checked against the API', { timeout: 20_000 }, () => {
  beforeEach(() => {
    localStorage.clear()
    saveBox()
  })

  it('leaves an unchanged box alone and says nothing', async () => {
    serve(offered())
    await renderCart()
    // The answer has arrived once it is remembered.
    await waitFor(() => expect(Object.keys(localStorage)).toContain('aura.builder-options.v1'))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(loadCart()[0]).toMatchObject({ price: 345 })
    expect(within(summary()).queryByText(/Complete the boxes/)).not.toBeInTheDocument()
  })

  // A hidden piece and a deleted one look the same from here: the API no longer lists it.
  it.each([
    ['hidden', [piece('oud', 18500)]],
    ['deleted, with another added', [piece('oud', 18500), piece('tea', 3900)]],
    ['sold out', [piece('oud', 18500), piece('dates', 6000, { is_available: false })]],
  ])('takes out a %s piece, says so and blocks checkout', async (_, items) => {
    serve(offered({ items }))
    await renderCart()

    const dialog = await screen.findByRole('dialog', { name: 'Your cart has changed' })
    expect(dialog).toHaveTextContent('no longer available and taken out: Dates.')
    expect(dialog).toHaveTextContent(/price changed from.*345\.00.*to.*225\.00/)
    expect(saved().items.map((item) => item.id)).toEqual(['oud'])
    expect(loadCart()[0]).toMatchObject({ price: 225 })

    await userEvent.click(within(dialog).getByRole('button', { name: 'OK' }))
    expect(screen.getByText(/This box is not full/)).toBeInTheDocument()
    expect(within(summary()).getByText(/Complete the boxes/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Checkout' })).toBeDisabled()
  })

  it('shows the new price and says so, keeping the box full', async () => {
    serve(offered({ oud: 20000 }))
    await renderCart()

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent(/price changed from.*345\.00.*to.*360\.00/)
    expect(loadCart()[0]).toMatchObject({ price: 360 })
    expect(screen.queryByText(/This box is not full/)).not.toBeInTheDocument()
  })

  it('says it in Arabic', async () => {
    serve(offered({ items: [piece('oud', 18500)] }))
    await renderCart('ar')

    const dialog = await screen.findByRole('dialog', { name: 'تغيّرت سلتك' })
    expect(dialog).toHaveTextContent('لم يعد متاحاً وأُزيل: ع Dates.')
  })

  it('replaces a card design that is gone, keeping what was written on it', async () => {
    const rose = option('rose', 500, { bg_color: '#F2D5D5', ink_color: '#710D2B' })
    serve({ ...offered(), card_styles: [rose] })
    await renderCart()

    const dialog = await screen.findByRole('dialog', { name: 'Your cart has changed' })
    expect(dialog).toHaveTextContent('the card design is no longer available, so it was replaced.')
    expect(dialog).toHaveTextContent(/price changed from.*345\.00.*to.*350\.00/)
    expect(saved().card).toMatchObject({ id: 'rose', price: 5, to: 'Lina', message: 'Hi' })
    expect(within(summary()).queryByText(/Complete the boxes/)).not.toBeInTheDocument()
  })

  it('keeps a box whose packaging is gone and blocks checkout until another is chosen', async () => {
    serve({
      ...offered(),
      packagings: [option('noir-grande', 6000, { capacity: 3, image: null })],
    })
    await renderCart()

    expect(await screen.findByText(/This packaging is no longer available/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(saved().packaging).toMatchObject({ id: 'plum-petite', price: 40 })
    expect(loadCart()[0]).toMatchObject({ price: 345 })
    expect(within(summary()).getByText(/Complete the boxes/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Checkout' })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: 'Complete the box' }))
    await screen.findByRole('complementary')
    expect(JSON.parse(localStorage.getItem(BUILDER_KEY)!)).toMatchObject({
      step: 0,
      pkgId: null,
      replaces: 'c1',
    })
  })

  it('says a box holds too much when the packaging got smaller, and removes nothing', async () => {
    serve({
      ...offered(),
      packagings: [option('plum-petite', 4000, { capacity: 2, image: null })],
    })
    await renderCart()

    expect(await screen.findByText(/This box holds more than fits/)).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(saved().items).toEqual(configuration.items)
    expect(within(summary()).getByText(/Complete the boxes/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Checkout' })).toBeDisabled()
  })

  it('changes nothing while the server has not answered', async () => {
    await renderCart()

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(saved().items).toHaveLength(2)
  })

  it('completes the box in the builder and puts it back in its place', async () => {
    serve(offered({ items: [piece('oud', 18500), piece('tea', 3900)] }))
    await renderCart()
    await userEvent.click(await screen.findByRole('button', { name: 'OK' }))
    await userEvent.click(screen.getByRole('button', { name: 'Complete the box' }))

    await userEvent.click(await screen.findByRole('button', { name: 'Add: tea' }))
    await userEvent.click(screen.getByRole('button', { name: 'Increase: tea' }))
    await userEvent.click(screen.getByRole('button', { name: 'Write the card' }))
    await userEvent.click(screen.getByRole('button', { name: 'Review your box' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add box to cart' }))

    const lines = loadCart()
    expect(lines).toHaveLength(1)
    expect(lines[0].id).not.toBe('c1')
    expect(lines[0]).toMatchObject({ price: 303, qty: 1 })
    expect(JSON.parse(localStorage.getItem(BUILDER_KEY)!).replaces).toBeUndefined()
  })
})

describe('ready-made boxes checked against the API', { timeout: 20_000 }, () => {
  const offer = (extra: object | null) =>
    vi.mocked(fetch).mockImplementation((url) =>
      Promise.resolve(
        new Response(
          JSON.stringify({
            data:
              String(url).endsWith('/products') && extra
                ? [option('oud-evening', 52000, { description: name('d'), ...extra })]
                : [],
          }),
        ),
      ),
    )

  beforeEach(() => {
    localStorage.clear()
    addToCart({ id: 'oud-evening', name: name('Oud Evening'), price: 485 })
  })

  it('takes the new price of a saved box and says so', async () => {
    offer({ is_available: true })
    await renderCart()

    const dialog = await screen.findByRole('dialog', { name: 'Your cart has changed' })
    expect(dialog).toHaveTextContent(/price changed from.*485\.00.*to.*520\.00/)
    expect(loadCart()[0]).toMatchObject({ price: 520, qty: 1 })
    expect(screen.getByRole('link', { name: 'Checkout', hidden: true })).toBeInTheDocument()
  })

  it.each([
    ['sold out', { is_available: false }, /sold out for now/],
    ['no longer offered', null, /no longer offered/],
  ])('keeps a box that is %s and blocks checkout', async (_, extra, said) => {
    offer(extra)
    await renderCart()

    expect(await screen.findByText(said)).toBeInTheDocument()
    expect(loadCart()).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Checkout', hidden: true })).toBeDisabled()
  })
})
