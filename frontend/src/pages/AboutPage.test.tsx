import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../app/routes'

const renderAt = (path: string) =>
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

describe('about page', () => {
  it.each([
    ['/en/about', 'We believe a gift is measured in attention, not price.', 'Calm'],
    ['/ar/about', 'نؤمن أن الهدية تُقاس بالانتباه، لا بالثمن.', 'الهدوء'],
  ])('tells the story and lists three values (%s)', (path, title, value) => {
    renderAt(path)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title)
    expect(within(screen.getByRole('main')).getAllByRole('heading', { level: 2 })).toHaveLength(3)
    expect(screen.getByRole('heading', { name: value })).toBeInTheDocument()
  })

  it('has no fake place or contact details', () => {
    renderAt('/en/about')

    expect(document.body).not.toHaveTextContent(/Riyadh|Saudi|\+966|@aura/)
  })
})
