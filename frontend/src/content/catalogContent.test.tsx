import { act, render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { queryClient } from '../app/queryClient'
import { routes } from '../app/routes'
import { occasions, products } from '../data/catalog'
import { readOccasions, readProducts } from './catalogContent'

const variant = (width: number) => ({ url: `http://api.test/media/${width}.webp`, width })
const row = (slug: string, more: object = {}) => ({
  slug,
  name: { ar: slug, en: slug },
  description: { ar: 'وصف', en: 'Text' },
  price_agorot: 12050,
  badge: null,
  brand: null,
  is_available: true,
  featured_position: null,
  images: [],
  occasions: ['thank-you'],
  ...more,
})

describe('reading the catalog', () => {
  it('keeps the built-in catalog for anything that is not a list', () => {
    expect(readProducts(undefined)).toBe(products)
    expect(readOccasions({ message: 'no' })).toBe(occasions)
  })

  it('takes an empty list as a real answer and drops rows it cannot show', () => {
    expect(readProducts([])).toEqual([])
    expect(readProducts([row(''), row('x', { price_agorot: '1' })])).toEqual([])
  })

  it('turns agorot into shekels and uses uploaded pictures first', () => {
    const [box] = readProducts([
      row('oud-evening', {
        images: [{ url: variant(720).url, variants: [720, 600, 480, 116].map(variant) }],
      }),
    ])

    expect(box.price).toBe(120.5)
    expect(box.photos).toEqual({
      photo: variant(720).url,
      compact: variant(480).url,
      thumb: variant(116).url,
    })
    expect(box.tag).toBeUndefined()
  })
})

describe('the site with the API’s catalog', () => {
  const remember = (rows: object[]) =>
    localStorage.setItem('aura.products.v1', JSON.stringify(rows))
  const open = (path: string) =>
    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

  it('shows an unavailable box that cannot be added, and a box without any picture', async () => {
    remember([row('brand-new', { is_available: false })])
    open('/en/gift-boxes')

    const card = (await screen.findByRole('heading', { name: 'brand-new' })).closest('article')!
    expect(within(card).getByRole('button', { name: 'Unavailable: brand-new' })).toBeDisabled()
    expect(card.querySelector('img')).toBeNull()
  })

  it('keeps the same picture elements when the answer matches what is shown', async () => {
    open('/en/gift-boxes')
    const heading = await screen.findByRole('heading', { name: 'Oud Evening' })
    const picture = heading.closest('article')!.querySelector('img')!
    const source = picture.getAttribute('src')

    act(() => {
      queryClient.setQueryData(
        ['products'],
        products.map((box) => ({
          slug: box.id,
          name: box.name,
          description: box.description,
          price_agorot: box.price * 100,
          badge: box.tag ?? null,
          brand: box.brand,
          is_available: true,
          featured_position: box.featured,
          images: [],
          occasions: box.occasions,
        })),
      )
    })

    expect(heading.closest('article')!.querySelector('img')).toBe(picture)
    expect(picture.getAttribute('src')).toBe(source)
  })

  it('lists the featured boxes in their places', async () => {
    remember([
      row('second', { featured_position: 2 }),
      row('other'),
      row('first', { featured_position: 1 }),
    ])
    open('/en')

    await screen.findByRole('heading', { name: 'first' })
    const names = [...document.querySelectorAll('article h3')].map((h) => h.textContent)
    expect(names).toEqual(['first', 'second'])
  })
})
