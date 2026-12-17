import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../app/routes'
import { CatalogGrid } from '../components/catalog/CatalogGrid'
import { products } from '../data/catalog'
import { I18nProvider } from '../i18n/I18nProvider'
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
      'Celebration 2',
      'Thanks & appreciation 2',
      'Rest & relaxation 1',
      'Corporate 1',
    ]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument()
    }
    expect(document.title).toBe('Gift boxes | AURA')
  })

  it('shows only the boxes of the chosen occasion, one choice at a time', async () => {
    renderAt('/en/gift-boxes')

    await userEvent.click(await screen.findByRole('button', { name: 'Celebration 2' }))
    expect(boxNames()).toEqual(['Add to cart: Oud Evening', 'Add to cart: Pearl Letter'])
    expect(screen.getByRole('button', { name: 'Celebration 2' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Thanks & appreciation 2' }))
    expect(boxNames()).toEqual(['Add to cart: Silk & Cacao', 'Add to cart: Morning Ritual'])
    expect(screen.getByRole('button', { name: 'Celebration 2' })).toHaveAttribute(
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

describe('catalog grid empty state', () => {
  it('offers a way back to all the boxes', async () => {
    const withoutCorporate = products.filter((product) => product.category !== 'corporate')
    render(
      <I18nProvider lang="en">
        <CatalogGrid products={withoutCorporate} />
      </I18nProvider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Corporate 0' }))
    expect(screen.getByText('There are no gift boxes for this occasion.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'View all gift boxes' }))
    expect(screen.getByRole('button', { name: 'All 5' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('article')).toHaveLength(5)
  })
})

describe('catalog assets', () => {
  it('maps every product id to a picture and nothing else', () => {
    expect(catalogImageIds.sort()).toEqual(products.map((product) => product.id).sort())
    expect(catalogPictures('unknown')).toBeUndefined()
  })
})
