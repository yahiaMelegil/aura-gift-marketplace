import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../app/routes'
import { products } from '../data/catalog'
import type { CustomBox } from '../lib/builder'
import { CART_KEY, addToCart, loadCart } from '../lib/cart'

/** The pages load on demand, so the helper waits until the page is there. */
const renderCart = async (lang = 'en') => {
  const view = render(
    <RouterProvider router={createMemoryRouter(routes, { initialEntries: [`/${lang}/cart`] })} />,
  )
  await screen.findByRole('heading', { level: 1 })
  return view
}

const box = { id: 'a', name: { ar: 'صندوق', en: 'Oud Evening' }, price: 485 }

const customBox = (
  id: string,
  to: string,
  message: string,
  price = 225,
): Parameters<typeof addToCart>[0] => {
  const configuration: CustomBox = {
    packaging: { id: 'plum-petite', name: { ar: 'الصغير', en: 'The Petite' }, price: 40 },
    items: [
      { id: 'oud', name: { ar: 'عطر عود', en: 'Oud parfum 10ml' }, price: 185, qty: 1 },
      { id: 'dates', name: { ar: 'تمور', en: 'Stuffed dates' }, price: 60, qty: 2 },
    ],
    card: {
      id: 'cream',
      name: { ar: 'كريمي كلاسيكي', en: 'Classic cream' },
      price: 0,
      to,
      from: 'Yahia',
      message,
    },
  }
  return {
    id,
    name: { ar: 'صندوق مخصص - الصغير', en: 'Custom box - The Petite' },
    price,
    custom: true,
    configuration,
  }
}

describe('cart page', () => {
  beforeEach(() => localStorage.clear())

  it('invites to the catalog when empty', async () => {
    await renderCart()

    expect(screen.getByRole('heading', { level: 1, name: 'Cart' })).toBeInTheDocument()
    expect(screen.getByText('Your cart is empty for now.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start with a box' })).toHaveAttribute(
      'href',
      '/en/gift-boxes',
    )
  })

  it('leaves the fee to the area below 500, changes quantity and removes a line', async () => {
    addToCart(box)
    await renderCart()
    const summary = screen.getByRole('complementary', { name: 'Order summary' })

    // The total is the boxes alone: the fee depends on the area, chosen at checkout.
    expect(within(summary).getAllByText(/485\.00/)).toHaveLength(2)
    expect(within(summary).getByText('From ₪25.00')).toBeInTheDocument()
    expect(within(summary).getByText(/worked out at checkout, free from/)).toHaveTextContent(
      '500.00',
    )
    expect(screen.getByText('One box')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Increase: Oud Evening' }))
    expect(loadCart()[0].qty).toBe(2)
    expect(within(summary).getByText('Free')).toBeInTheDocument()
    expect(within(summary).getAllByText(/970\.00/)).toHaveLength(2)
    expect(screen.getByText('2 boxes')).toBeInTheDocument()
    expect(screen.getByText(/Unit price/)).toHaveTextContent('485.00')
    expect(within(summary).queryByText(/worked out at checkout/)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Remove: Oud Evening' }))
    expect(loadCart()).toEqual([])
    expect(screen.getByText('Your cart is empty for now.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it('stops the quantity at 1 and says why', async () => {
    addToCart(box)
    await renderCart()

    const minus = screen.getByRole('button', { name: 'Decrease: Oud Evening' })
    expect(minus).toBeDisabled()
    expect(minus).toHaveAttribute('title', 'Minimum quantity is 1')
    await userEvent.click(screen.getByRole('button', { name: 'Increase: Oud Evening' }))
    expect(screen.getByRole('button', { name: 'Decrease: Oud Evening' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: 'Decrease: Oud Evening' }))
    expect(loadCart()[0].qty).toBe(1)
  })

  it('leads to the checkout and says cash on delivery', async () => {
    addToCart(box)
    await renderCart()

    expect(screen.getByRole('link', { name: 'Checkout' })).toHaveAttribute('href', '/en/checkout')
    expect(within(screen.getByRole('main')).getByText('Cash on delivery')).toBeInTheDocument()
    expect(screen.getByText('Trial version: do not enter real data.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue shopping' })).toHaveAttribute(
      'href',
      '/en/gift-boxes',
    )
  })

  it('shows a ready-made box with its thumbnail from the catalog pictures', async () => {
    const oud = products.find((product) => product.id === 'oud-evening')!
    addToCart({ id: oud.id, name: oud.name, price: oud.price, image: oud.image })
    await renderCart()

    const picture = document.querySelector('li img')!
    expect(picture).toHaveAttribute('src', '/images/catalog/products/oud-evening-compact.webp')
    expect(screen.queryByText('Custom gift box')).not.toBeInTheDocument()
  })

  it('shows what a custom box contains, with the card on its paper', async () => {
    addToCart(customBox('c1', 'Lina', 'Happy birthday'))
    await renderCart()

    expect(screen.getByText('Custom gift box')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'The Petite' })).toBeInTheDocument()
    expect(document.querySelector('li img')).toHaveAttribute(
      'src',
      '/images/builder/packaging/small-box.webp',
    )
    expect(screen.getByText('3 pieces • Classic cream card')).toBeInTheDocument()
    expect(screen.getByText('Oud parfum 10ml')).toBeInTheDocument()
    expect(screen.getByText('Stuffed dates')).toBeInTheDocument()
    expect(screen.getByText('Lina')).toBeInTheDocument()
    expect(screen.getByText('Happy birthday')).toBeInTheDocument()
    expect(screen.getByText('Yahia')).toBeInTheDocument()
  })

  it('opens the details and keeps the choice when the cart changes', async () => {
    addToCart(customBox('c1', 'Lina', 'Hi'))
    await renderCart()

    const details = document.querySelector('details')!
    expect(details.open).toBe(false)
    await userEvent.click(screen.getByText('Box details'))
    await waitFor(() => expect(details.open).toBe(true))
    act(() => addToCart(box))
    expect(await screen.findByRole('heading', { name: 'Oud Evening' })).toBeInTheDocument()
    expect(document.querySelector('details')!.open).toBe(true)
  })

  it('tells two boxes with the same packaging apart', async () => {
    addToCart(customBox('c1', 'Lina', 'First message'))
    addToCart(customBox('c2', 'Sami', 'Second message'))
    addToCart(box)
    await renderCart()

    expect(screen.getByText('3 boxes')).toBeInTheDocument()
    expect(screen.getByText('First message')).toBeInTheDocument()
    expect(screen.getByText('Second message')).toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'Remove: Custom box - The Petite (2: Sami)' }),
    )
    expect(loadCart().map((line) => line.id)).toEqual(['c1', 'a'])
    expect(screen.queryByText('Second message')).not.toBeInTheDocument()
    expect(screen.getByText('First message')).toBeInTheDocument()
  })

  it('counts boxes in Arabic with the right plural', async () => {
    addToCart(box)
    addToCart(box)
    await renderCart('ar')

    expect(screen.getByRole('heading', { level: 1, name: 'السلة' })).toBeInTheDocument()
    expect(screen.getByText('صندوقان')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'إتمام الطلب' })).toBeInTheDocument()
  })

  it('never overwrites a damaged cart on its own, only when the buyer asks', async () => {
    localStorage.setItem(CART_KEY, 'not json')
    await renderCart()

    expect(screen.getByRole('alert')).toHaveTextContent('damaged')
    expect(localStorage.getItem(CART_KEY)).toBe('not json')

    await userEvent.click(screen.getByRole('button', { name: 'Empty the cart' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Your cart is empty for now.')).toBeInTheDocument()
  })
})
