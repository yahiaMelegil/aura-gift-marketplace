import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../app/routes'
import { products } from '../data/catalog'
import { catalogImageIds, catalogPictures } from '../lib/catalogAssets'

const renderAt = (path: string) =>
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

const boxNames = () =>
  screen.queryAllByRole('button', { name: /^Add to cart:/ }).map((button) => button.ariaLabel)

describe('catalog page', () => {
  it('shows the six boxes, the hero and a count per occasion', async () => {
    renderAt('/en/gift-boxes')

    expect(await screen.findByRole('heading', { name: 'Atelier Box' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Gift boxes' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Build your own box' })).toHaveAttribute(
      'href',
      '/en/build-your-box',
    )
    expect(boxNames()).toHaveLength(6)
    expect(screen.getByRole('button', { name: 'All 6' })).toHaveAttribute('aria-pressed', 'true')
    for (const name of [
      'Birthdays 2',
      'Graduation 2',
      'Thank you 2',
      'Rest & relaxation 1',
      'Corporate 1',
    ]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
    // An occasion without a box is not a filter.
    expect(screen.queryByRole('button', { name: /New baby|Ramadan/ })).not.toBeInTheDocument()
    expect(document.title).toBe('Gift boxes | AURA')
  })

  it('shows only the boxes of the chosen occasion, one choice at a time', async () => {
    renderAt('/en/gift-boxes')

    await userEvent.click(await screen.findByRole('button', { name: 'Birthdays 2' }))
    expect(boxNames()).toEqual(['Add to cart: Oud Evening', 'Add to cart: Pearl Letter'])
    expect(screen.getByRole('button', { name: 'Birthdays 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Thank you 2' }))
    expect(boxNames()).toEqual(['Add to cart: Silk & Cacao', 'Add to cart: Morning Ritual'])
    expect(screen.getByRole('button', { name: 'Birthdays 2' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Corporate 1' }))
    expect(boxNames()).toEqual(['Add to cart: Atelier Box'])
  })

  it('shows the price from the formatter and a badge only when the data has one', async () => {
    renderAt('/en/gift-boxes')
    await screen.findByRole('heading', { name: 'Oud Evening' })

    const oud = screen.getByRole('heading', { name: 'Oud Evening' }).closest('article')!
    expect(within(oud).getByText('Bestseller')).toBeInTheDocument()
    expect(within(oud).getByText('₪485.00')).toBeInTheDocument()
    const silk = screen.getByRole('heading', { name: 'Silk & Cacao' }).closest('article')!
    expect(within(silk).queryByText(/Bestseller|New|Limited/)).not.toBeInTheDocument()
  })

  it('has no details page yet, so the view control is disabled and says so', async () => {
    renderAt('/en/gift-boxes')
    await screen.findByRole('heading', { name: 'Oud Evening' })

    const view = screen.getByRole('button', { name: 'View gift box: Oud Evening (coming soon)' })
    expect(view).toBeDisabled()
  })

  it('renders in Arabic', async () => {
    renderAt('/ar/gift-boxes')

    expect(await screen.findByRole('heading', { level: 1, name: 'صناديق الهدايا' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'الكل 6' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('catalog filter in the address', () => {
  it('opens filtered, and writes the choice back', async () => {
    const router = createMemoryRouter(routes, {
      initialEntries: ['/en/gift-boxes?occasion=thank-you'],
    })
    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('button', { name: 'Thank you 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(boxNames()).toEqual(['Add to cart: Silk & Cacao', 'Add to cart: Morning Ritual'])

    await userEvent.click(screen.getByRole('button', { name: 'Corporate 1' }))
    expect(router.state.location.search).toBe('?occasion=corporate')
    await userEvent.click(screen.getByRole('button', { name: 'All 6' }))
    expect(router.state.location.search).toBe('')
  })

  it('offers a way back from an occasion without boxes', async () => {
    renderAt('/en/gift-boxes?occasion=new-baby')

    expect(
      await screen.findByText('There are no gift boxes for this occasion.'),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'View all gift boxes' }))
    expect(boxNames()).toHaveLength(6)
  })

  it('shows everything for an occasion it does not know', async () => {
    renderAt('/en/gift-boxes?occasion=nothing')

    expect(await screen.findByRole('button', { name: 'All 6' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})

describe('catalog assets', () => {
  it('maps every product id to a picture and nothing else', () => {
    expect(catalogImageIds.sort()).toEqual(products.map((product) => product.id).sort())
    expect(catalogPictures('unknown')).toBeUndefined()
  })
})
