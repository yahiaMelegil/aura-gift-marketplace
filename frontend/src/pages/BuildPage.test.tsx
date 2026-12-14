import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../app/routes'
import { BUILDER_KEY } from '../lib/builder'
import { loadCart } from '../lib/cart'

const renderBuilder = () =>
  render(
    <RouterProvider
      router={createMemoryRouter(routes, { initialEntries: ['/en/build-your-box'] })}
    />,
  )

const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const next = () => click('Continue')

describe('box builder', () => {
  beforeEach(() => localStorage.clear())

  it('builds a box, shows the price only at the review and adds it to the cart', async () => {
    renderBuilder()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()

    await userEvent.click(screen.getByRole('radio', { name: /The Petite/ }))
    await next()
    await click(/Oud parfum/)
    expect(document.body).not.toHaveTextContent('₪')
    await next()
    await userEvent.type(screen.getByLabelText('To'), 'Lina')
    await next()

    // 40 packaging + 185 oud + 0 card
    expect(screen.getByText(/225\.00/)).toBeInTheDocument()
    await click('Add box to cart')

    expect(screen.getByRole('status')).toHaveTextContent('Your box is in the cart')
    expect(loadCart()).toMatchObject([{ price: 225, qty: 1, custom: true }])
  })

  it('stops at the capacity of the box and keeps the draft after a reload', async () => {
    const first = renderBuilder()
    await userEvent.click(screen.getByRole('radio', { name: /The Petite/ }))
    await next()
    await click(/Rose tea/)
    for (let i = 0; i < 3; i++) await click('Increase: Rose tea')

    expect(screen.getByText('Your box is full')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Increase: Rose tea' })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Bath salts/ })).toBeDisabled()

    first.unmount()
    renderBuilder()
    expect(screen.getByRole('group', { name: 'Quantity: Rose tea' })).toHaveTextContent('4')
  })

  it('reports a damaged draft and can start over', async () => {
    localStorage.setItem(BUILDER_KEY, '{"step":9}')
    renderBuilder()

    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved')
    await userEvent.click(screen.getAllByRole('button', { name: 'Start over' })[0])

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
