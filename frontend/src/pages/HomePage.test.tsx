import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../app/routes'

const renderAt = (path: string) =>
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

describe('home page', () => {
  it('links the hero to the builder and the catalog', () => {
    renderAt('/en')

    expect(screen.getByRole('link', { name: 'Start building your box' })).toHaveAttribute(
      'href',
      '/en/build-your-box',
    )
    expect(screen.getByRole('link', { name: 'Browse ready-to-gift boxes' })).toHaveAttribute(
      'href',
      '/en/gift-boxes',
    )
  })

  it.each([
    ['ar', 'شحن مجاني من 500 ₪'],
    ['en', 'Free shipping from 500 ₪'],
  ])('promises free shipping, not Riyadh delivery (%s)', (lang, promise) => {
    renderAt(`/${lang}`)

    expect(screen.getAllByText(promise)).not.toHaveLength(0)
    expect(document.body).not.toHaveTextContent(/الرياض|Riyadh/)
  })
})

describe('featured boxes', () => {
  it('shows three boxes with shekel prices', async () => {
    renderAt('/en')

    expect(await screen.findByRole('heading', { name: 'Oud Evening' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Add to cart:/ })).toHaveLength(3)
    expect(screen.getByText('₪485.00')).toBeInTheDocument()
  })

  it('adds a box to the cart and shows the count in the header', async () => {
    localStorage.clear()
    renderAt('/en')

    await userEvent.click(await screen.findByRole('button', { name: 'Add to cart: Oud Evening' }))

    const header = within(screen.getByRole('banner'))
    expect(header.getByRole('link', { name: 'Cart' })).toHaveTextContent('1')
    expect(screen.getByText('Added to cart')).toBeInTheDocument()
  })
})

describe('story sections', () => {
  it('lists the occasions and links to the story, without any testimonial', async () => {
    renderAt('/en')

    expect(await screen.findByRole('link', { name: /Birthdays/ })).toHaveAttribute(
      'href',
      '/en/gift-boxes?occasion=birthdays',
    )
    // Two occasions are kept off the home page.
    expect(screen.queryByRole('link', { name: /Corporate/ })).not.toBeInTheDocument()
    // No made-up totals next to the occasions: only the index and the name.
    expect(screen.getByRole('link', { name: /Birthdays/ })).toHaveTextContent(/^01Birthdays$/)
    expect(screen.getByRole('link', { name: 'Our story' })).toHaveAttribute('href', '/en/about')
    expect(document.querySelector('blockquote')).toBeNull()
  })
})
