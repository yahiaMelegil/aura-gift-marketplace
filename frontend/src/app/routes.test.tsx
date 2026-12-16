import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import { routes } from './routes'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

afterEach(() => {
  localStorage.clear()
})

describe('language routing', () => {
  it('redirects the root to Arabic by default', async () => {
    const router = renderAt('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: /هدية تشبههم/ }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/ar')
  })

  it('redirects the root to the saved language', async () => {
    localStorage.setItem('aura.lang', 'en')
    const router = renderAt('/')

    expect(
      await screen.findByRole('heading', { level: 1, name: /A gift that feels like them/ }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/en')
  })

  it.each([
    ['ar', 'rtl'],
    ['en', 'ltr'],
  ])('sets lang and dir for /%s', (lang, dir) => {
    renderAt(`/${lang}`)

    expect(document.documentElement).toHaveAttribute('lang', lang)
    expect(document.documentElement).toHaveAttribute('dir', dir)
  })

  it('redirects an unsupported language to the default one', async () => {
    const router = renderAt('/fr')

    expect(
      await screen.findByRole('heading', { level: 1, name: /هدية تشبههم/ }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/ar')
  })

  it('switches language, keeps the rest of the address and remembers the choice', async () => {
    const router = renderAt('/ar/some/page?q=1#top')

    await userEvent.click(screen.getByRole('link', { name: 'Switch to English' }))

    expect(router.state.location).toMatchObject({
      pathname: '/en/some/page',
      search: '?q=1',
      hash: '#top',
    })
    expect(document.documentElement).toHaveAttribute('dir', 'ltr')
    expect(localStorage.getItem('aura.lang')).toBe('en')
  })

  it('shows the not found page with a dynamic title', () => {
    renderAt('/en/nothing')

    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/en')
    expect(document.title).toBe('Page not found | AURA')
  })
})
