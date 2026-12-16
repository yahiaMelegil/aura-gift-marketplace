import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../../app/routes'

const open = (path: string) => {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
  return screen.getByRole('banner')
}

const PAGES = [
  '/en',
  '/en/gift-boxes',
  '/en/build-your-box',
  '/en/cart',
  '/en/about',
  '/en/contact',
]

describe('site header', () => {
  it.each([...PAGES, '/ar', '/ar/cart', '/en/no-such-page'])(
    'is the same light header on %s',
    (path) => {
      const header = open(path)
      expect(header).toHaveClass('bg-background/85')
      expect(header).not.toHaveClass('on-dark')
      expect(header.className).not.toMatch(/#67162D|sidebar/)
    },
  )

  it('has Home as the first link of the navigation, in both languages', () => {
    const en = open('/en/about')
    const links = within(within(en).getByRole('navigation', { name: 'Main' })).getAllByRole('link')
    expect(links.map((link) => link.textContent)).toEqual([
      'Home',
      'Gift Boxes',
      'Build a Box',
      'About',
      'Contact',
    ])
    expect(links[0]).toHaveAttribute('href', '/en')
  })

  it('has Home first in Arabic', () => {
    const ar = open('/ar')
    const nav = within(ar).getByRole('navigation', { name: 'التنقل الرئيسي' })
    expect(within(nav).getAllByRole('link')[0]).toHaveTextContent('الرئيسية')
  })

  it.each([
    ['/en', 'Home'],
    ['/en/gift-boxes', 'Gift Boxes'],
    ['/en/build-your-box', 'Build a Box'],
    ['/en/about', 'About'],
    ['/en/contact', 'Contact'],
  ])('marks only the current page as active on %s', (path, current) => {
    const header = open(path)
    const nav = within(header).getByRole('navigation', { name: 'Main' })
    const active = within(nav)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page')
    expect(active.map((link) => link.textContent)).toEqual([current])
  })

  it('keeps the logo as a link to the home page', () => {
    const header = open('/en/cart')
    const logo = header.querySelector('a[aria-label="Home"]')
    expect(logo).toHaveAttribute('href', '/en')
    expect(logo?.querySelector('img')).toHaveAttribute('alt', 'AURA')
  })
})
