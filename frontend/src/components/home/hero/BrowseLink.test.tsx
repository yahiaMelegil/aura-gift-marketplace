import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../../../app/routes'

const renderHome = (path: string) =>
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

describe('hero browse link', () => {
  it.each([
    ['/en', 'Browse ready-to-gift boxes', '/en/gift-boxes', 1],
    ['/ar', 'تصفّح الصناديق الجاهزة', '/ar/gift-boxes', -1],
  ])('goes to the ready boxes in %s and fans the pile the right way', (path, name, href, turn) => {
    renderHome(path)
    const link = screen.getByRole('link', { name })

    expect(link).toHaveAttribute('href', href)
    expect(link.querySelector<HTMLElement>('.hero-pile')!.style.getPropertyValue('--d')).toBe(
      String(turn),
    )
    expect(
      link.querySelector<HTMLElement>('.hero-browse-arrow')!.style.getPropertyValue('--d'),
    ).toBe(String(turn))
  })

  it('keeps a pile of three real, decorative thumbnails always in the page', () => {
    renderHome('/en')
    const link = screen.getByRole('link', { name: 'Browse ready-to-gift boxes' })
    const boxes = link.querySelectorAll('img')

    expect(boxes).toHaveLength(3)
    boxes.forEach((box) => {
      expect(box).toHaveAttribute('alt', '')
      expect(box).toHaveAttribute('aria-hidden', 'true')
      expect(box.getAttribute('src')).toMatch(/^\/images\/thumbs\/box-[a-z]+-116\.webp$/)
    })
    // The link's accessible name is its text only: the pile adds nothing for screen readers.
    expect(link).toHaveAccessibleName('Browse ready-to-gift boxes')
  })

  it('is reachable by keyboard', () => {
    renderHome('/en')
    const link = screen.getByRole('link', { name: 'Browse ready-to-gift boxes' })

    link.focus()

    expect(link).toHaveFocus()
  })
})
