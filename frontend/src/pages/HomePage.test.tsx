import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../app/routes'

const renderAt = (path: string) =>
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

describe('home page', () => {
  it('links the hero to the builder and the catalog', () => {
    renderAt('/en')

    expect(screen.getByRole('link', { name: 'Build your box' })).toHaveAttribute(
      'href',
      '/en/build-your-box',
    )
    expect(screen.getByRole('link', { name: 'Browse gift boxes' })).toHaveAttribute(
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
