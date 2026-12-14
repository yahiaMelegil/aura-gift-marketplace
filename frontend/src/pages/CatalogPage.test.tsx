import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../app/routes'

const renderAt = (path: string) =>
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

const boxNames = () =>
  screen.queryAllByRole('button', { name: /^Add to cart:/ }).map((button) => button.ariaLabel)

describe('catalog page', () => {
  it('shows the six boxes with a count per category', async () => {
    renderAt('/en/gift-boxes')

    expect(await screen.findByRole('heading', { name: 'The Atelier Box' })).toBeInTheDocument()
    expect(boxNames()).toHaveLength(6)
    expect(screen.getByRole('button', { name: 'All 6' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.title).toBe('Gift Boxes | AURA')
  })

  it('shows only the boxes of the chosen category', async () => {
    renderAt('/en/gift-boxes')

    await userEvent.click(await screen.findByRole('button', { name: 'Celebration 2' }))

    expect(boxNames()).toEqual(['Add to cart: Oud Evening', 'Add to cart: Pearl Letter'])
    expect(screen.getByRole('button', { name: 'Celebration 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
