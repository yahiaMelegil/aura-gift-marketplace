import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../app/routes'
import { CART_KEY, addToCart, loadCart } from '../lib/cart'

const renderCart = (lang = 'en') =>
  render(
    <RouterProvider router={createMemoryRouter(routes, { initialEntries: [`/${lang}/cart`] })} />,
  )

const box = { id: 'a', name: { ar: 'صندوق', en: 'Oud Evening' }, price: 485 }

describe('cart page', () => {
  beforeEach(() => localStorage.clear())

  it('invites to the catalog when empty', () => {
    renderCart()

    expect(screen.getByText('Your cart is empty for now.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start with a box' })).toHaveAttribute(
      'href',
      '/en/gift-boxes',
    )
  })

  it('adds shipping below 500, changes quantity and removes a line', async () => {
    addToCart(box)
    renderCart()
    const summary = screen.getByRole('complementary')

    expect(within(summary).getByText(/510\.00/)).toBeInTheDocument()
    expect(within(summary).getByText(/25\.00/)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Increase: Oud Evening' }))
    expect(loadCart()[0].qty).toBe(2)
    expect(within(summary).getByText('Free')).toBeInTheDocument()
    expect(within(summary).getAllByText(/970\.00/)).toHaveLength(2)

    await userEvent.click(screen.getByRole('button', { name: 'Remove: Oud Evening' }))
    expect(loadCart()).toEqual([])
    expect(screen.getByText('Your cart is empty for now.')).toBeInTheDocument()
  })

  it('shows what a custom box contains', () => {
    addToCart({
      id: 'custom-1',
      name: { ar: 'صندوق مخصص', en: 'Custom box - The Petite' },
      price: 225,
      custom: true,
      configuration: {
        packaging: { id: 'plum-petite', name: { ar: 'الصغير', en: 'The Petite' }, price: 40 },
        items: [{ id: 'oud', name: { ar: 'عطر', en: 'Oud parfum 10ml' }, price: 185, qty: 1 }],
        card: {
          id: 'cream',
          name: { ar: 'كريمي', en: 'Classic cream' },
          price: 0,
          to: 'Lina',
          from: '',
          message: '',
        },
      },
    })
    renderCart()

    expect(screen.getByText('Oud parfum 10ml × 1')).toBeInTheDocument()
    expect(screen.getByText('Lina')).toBeInTheDocument()
  })

  it('never overwrites a damaged cart on its own, only when the buyer asks', async () => {
    localStorage.setItem(CART_KEY, 'not json')
    renderCart()

    expect(screen.getByRole('alert')).toHaveTextContent('damaged')
    expect(localStorage.getItem(CART_KEY)).toBe('not json')

    await userEvent.click(screen.getByRole('button', { name: 'Empty the cart' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText('Your cart is empty for now.')).toBeInTheDocument()
  })
})
