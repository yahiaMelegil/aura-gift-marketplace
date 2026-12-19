import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../app/routes'

/** The pages load on demand, so the helper waits until the page is there. */
const renderAt = async (path: string) => {
  const view = render(
    <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />,
  )
  await screen.findByRole('heading', { level: 1 })
  return view
}

describe('about page', () => {
  it.each([
    ['/en/about', 'The details make the gift.', 'Calm'],
    ['/ar/about', 'قيمة الهدية في تفاصيلها.', 'الهدوء'],
  ])('tells the story and lists three values (%s)', async (path, title, value) => {
    await renderAt(path)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title)
    expect(within(screen.getByRole('main')).getAllByRole('heading', { level: 2 })).toHaveLength(3)
    expect(screen.getByRole('heading', { name: value })).toBeInTheDocument()
  })

  it('shows the workshop picture with a translated description and lazy value pictures', async () => {
    await renderAt('/en/about')
    const main = screen.getByRole('main')

    expect(within(main).getByRole('img')).toHaveAccessibleName(/Hands tying a champagne ribbon/)
    const lazy = main.querySelectorAll('img[loading="lazy"][alt=""]')
    expect(lazy).toHaveLength(3)
    expect(lazy[0].getAttribute('srcset')).toContain('attention-480.webp 480w')
  })

  it('has no fake place or contact details', async () => {
    await renderAt('/en/about')

    expect(document.body).not.toHaveTextContent(/Riyadh|Saudi|\+966|@aura/)
  })
})
