import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from '../../app/routes'

async function openMenu(path = '/en') {
  const user = userEvent.setup()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  const button = screen.getByRole('button', { name: 'Menu' })
  await user.click(button)
  return { user, router, button, dialog: screen.getByRole('dialog', { name: 'Menu' }) }
}

describe('mobile menu', () => {
  it('opens with focus inside and the page locked', async () => {
    const { button, dialog } = await openMenu()

    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveAccessibleName('Close')
    expect(within(dialog).getAllByRole('link')[0]).toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('closes with the toggle (now an X) and returns focus', async () => {
    const { user, button } = await openMenu()

    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })

  it('closes with Escape and returns focus', async () => {
    const { user, button } = await openMenu()

    await user.keyboard('{Escape}')

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })

  it('keeps Tab inside the menu', async () => {
    const { user, dialog } = await openMenu()

    // The toggle in the header belongs to the loop; the language link is the last stop of the panel.
    await user.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
    await user.tab({ shift: true })
    expect(within(dialog).getByRole('link', { name: 'التبديل إلى العربية' })).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Close' })).toHaveFocus()
  })

  it('closes after following a link', async () => {
    const { user, router, dialog } = await openMenu()

    await user.click(within(dialog).getByRole('link', { name: 'About' }))

    expect(router.state.location.pathname).toBe('/en/about')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('closes on navigation that did not start in the menu', async () => {
    const { router } = await openMenu()

    await act(() => router.navigate('/en/contact'))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('lists Home first and marks the current page', async () => {
    const { dialog } = await openMenu('/en/about')

    const links = within(dialog)
      .getAllByRole('link')
      .filter((link) => link.closest('nav'))
    expect(links.map((link) => link.textContent)).toEqual([
      'Home',
      'Gift Boxes',
      'Build a Box',
      'About',
      'Contact',
      'Cart',
    ])
    expect(within(dialog).getByRole('link', { name: 'About' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(dialog).getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  })

  it('closes when the dimmed page is clicked', async () => {
    const { user } = await openMenu()

    await user.click(document.querySelector('.menu-scrim')!)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('is a light panel like the header', async () => {
    const { dialog } = await openMenu()

    expect(dialog).toHaveClass('bg-background')
    expect(dialog).not.toHaveClass('on-dark')
  })
})
