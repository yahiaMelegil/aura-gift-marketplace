import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from '../app/routes'
import { BUILDER_KEY } from '../lib/builder'
import { loadCart } from '../lib/cart'

/** The pages load on demand, so the helper waits until the page is there. */
const renderBuilder = async (path = '/en/build-your-box') => {
  const view = render(
    <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />,
  )
  await screen.findByRole('heading', { level: 1 })
  // The choices are drawn after the title, in a render of their own.
  await screen.findByRole('complementary')
  return view
}

const click = (name: string | RegExp) => userEvent.click(screen.getByRole('button', { name }))
const choosePackaging = (name: RegExp) => userEvent.click(screen.getByRole('radio', { name }))
const toContents = () => click('Choose contents')
const toCard = () => click('Write the card')
const toReview = () => click('Review your box')
/** Adds rose tea until the box holds `size` pieces; `have` are already in it. */
const fill = async (size: number, have = 0) => {
  await click(/Add: Rose tea/)
  for (let i = have + 1; i < size; i++) await click('Increase: Rose tea')
}
const rose = (qty: number) =>
  within(screen.getByRole('group', { name: 'Quantity: Rose tea' })).getByText(String(qty))

describe('box builder', { timeout: 20_000 }, () => {
  beforeEach(() => localStorage.clear())

  it('builds a box, shows the price only at the review and adds it to the cart', async () => {
    await renderBuilder()
    expect(screen.getByRole('button', { name: 'Choose contents' })).toBeDisabled()

    await choosePackaging(/The Petite/)
    await toContents()
    await click(/Add: Oud parfum/)
    await fill(4, 1)
    expect(screen.getByRole('main')).not.toHaveTextContent('₪')
    await toCard()
    await userEvent.type(screen.getByLabelText('To'), 'Lina')
    await toReview()

    // 40 packaging + 185 oud + 3 x 39 rose tea + 0 card
    expect(screen.getByText(/342\.00/)).toBeInTheDocument()
    await click('Add box to cart')

    expect(screen.getByRole('status')).toHaveTextContent('Your box is in the cart')
    expect(loadCart()).toMatchObject([{ price: 342, qty: 1, custom: true }])
  })

  it('adds the box once when the button is double clicked', async () => {
    await renderBuilder()
    await choosePackaging(/The Petite/)
    await toContents()
    await fill(4)
    await toCard()
    await toReview()
    await userEvent.dblClick(screen.getByRole('button', { name: 'Add box to cart' }))

    expect(loadCart()).toHaveLength(1)
  })

  it('stops at the capacity of the box and keeps the draft after a reload', async () => {
    const first = await renderBuilder()
    await choosePackaging(/The Petite/)
    await toContents()
    await click(/Add: Rose tea/)
    for (let i = 0; i < 3; i++) await click('Increase: Rose tea')

    expect(screen.getByText('Your box is full')).toBeInTheDocument()
    expect(screen.getAllByText('4 of 4 pieces').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Increase: Rose tea' })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Add: Bath salts/ })).toBeDisabled()
    // Taking a piece out is still possible at the limit.
    expect(screen.getByRole('button', { name: 'Decrease: Rose tea' })).toBeEnabled()

    first.unmount()
    await renderBuilder()
    expect(rose(4)).toBeInTheDocument()
  })

  it('asks for a full box, saying how many pieces are left', async () => {
    await renderBuilder()
    await choosePackaging(/The Petite/)
    await toContents()
    const next = screen.getByRole('button', { name: 'Write the card' })
    const left = () => screen.getByRole('status')

    expect(left()).toHaveTextContent('4 more pieces to fill the box')
    await fill(3)
    expect(left()).toHaveTextContent('1 more piece to fill the box')
    expect(next).toBeDisabled()
    await click('Increase: Rose tea')
    expect(left()).toHaveTextContent('Your box is full')
    expect(next).toBeEnabled()
  })

  it('counts in Arabic with the singular and the dual', async () => {
    await renderBuilder('/ar/build-your-box')
    await choosePackaging(/الصغير/)
    await click('اختيار المحتويات')
    await click(/أضف: شاي الورد/)
    await click(/زيادة: شاي الورد/)
    expect(screen.getByRole('status')).toHaveTextContent('باقي قطعتان')
    await click(/زيادة: شاي الورد/)
    expect(screen.getByRole('status')).toHaveTextContent('باقي قطعة واحدة')
  })

  /** Three rose tea, one oud, then two more rose tea: six pieces in the big box. */
  const sixThenPetite = async () => {
    await renderBuilder()
    await choosePackaging(/The Burgundy/)
    await toContents()
    await fill(3)
    await click(/Add: Oud parfum/)
    for (let i = 0; i < 2; i++) await click('Increase: Rose tea')
    await click('Back')
    await choosePackaging(/The Petite/)
    return screen.getByRole('dialog', { name: 'Too many pieces for The Petite' })
  }

  it('asks before a smaller box takes pieces out, and cancelling changes nothing', async () => {
    const dialog = await sixThenPetite()
    expect(dialog).toHaveTextContent('It holds 4 pieces and you have 6 pieces')
    expect(screen.getByRole('radio', { name: /The Burgundy/ })).toBeChecked()

    await click('Cancel the change')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await toContents()
    expect(rose(5)).toBeInTheDocument()
  })

  it('removes the pieces added last, not the last kind chosen', async () => {
    const dialog = await sixThenPetite()
    expect(within(dialog).getByRole('listitem')).toHaveTextContent('Rose tea2')

    await click('Remove the last added pieces')
    expect(screen.getByRole('radio', { name: /The Petite/ })).toBeChecked()
    await toContents()
    expect(rose(3)).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Quantity: Oud parfum 10ml' })).toBeInTheDocument()
  })

  it('opens an older, part-filled draft at the contents with nothing lost', async () => {
    localStorage.setItem(
      BUILDER_KEY,
      JSON.stringify({
        step: 3,
        pkgId: 'plum-petite',
        quantities: { tea: 2 },
        styleId: 'cream',
        to: 'Lina',
        from: '',
        message: '',
        addedLineId: null,
      }),
    )
    await renderBuilder()

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(rose(2)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Write the card' })).toBeDisabled()
  })

  it('starts empty and moves focus to the new step heading', async () => {
    await renderBuilder()
    expect(screen.getByText('Choose packaging to see your box here.')).toBeInTheDocument()

    await choosePackaging(/The Keepsake/)
    expect(screen.queryByText('Choose packaging to see your box here.')).not.toBeInTheDocument()
    await toContents()
    expect(screen.getAllByText('Nothing chosen yet').length).toBeGreaterThan(0)
    expect(screen.getByRole('heading', { level: 2, name: 'Choose the contents' })).toHaveFocus()
    expect(screen.getByRole('button', { name: 'Write the card' })).toBeDisabled()

    await click(/Add: Silk scarf/)
    await fill(6, 1)
    await toCard()
    expect(screen.getByRole('heading', { level: 2, name: 'Write the card' })).toHaveFocus()
  })

  it('shows the card text in the preview and the summary, and counts the characters', async () => {
    await renderBuilder()
    await choosePackaging(/The Keepsake/)
    await toContents()
    await click(/Add: Silk scarf/)
    await fill(6, 1)
    await toCard()
    await userEvent.click(screen.getByRole('radio', { name: /Burgundy with gold lettering/ }))
    await userEvent.type(screen.getByLabelText('To'), 'Lina')
    await userEvent.type(screen.getByLabelText('From'), 'Omar')
    await userEvent.type(screen.getByLabelText('Message'), 'Happy birthday')

    expect(screen.getAllByText('Happy birthday')).toHaveLength(3) // field, preview, summary
    expect(screen.getByText('14 / 240')).toBeInTheDocument()
    expect(screen.getByLabelText('Message')).toHaveAttribute('maxlength', '240')
  })

  it('goes back to a step from the review with the box data intact', async () => {
    await renderBuilder()
    await choosePackaging(/The Petite/)
    await toContents()
    await fill(4)
    await toCard()
    await toReview()
    await click('Edit: Packaging')

    expect(screen.getByRole('radio', { name: /The Petite/ })).toBeChecked()
    await toContents()
    expect(rose(4)).toBeInTheDocument()
  })

  it('opens the steps from the progress bar only when the builder allows it', async () => {
    await renderBuilder()
    const bar = screen.getByRole('navigation', { name: 'Progress' })
    expect(within(bar).getByRole('button', { name: 'Contents' })).toBeDisabled()

    await choosePackaging(/The Petite/)
    expect(within(bar).getByRole('button', { name: 'Contents' })).toBeEnabled()
    expect(within(bar).getByRole('button', { name: 'Card' })).toBeDisabled()
    expect(within(bar).getByRole('button', { name: 'Packaging' })).toHaveAttribute(
      'aria-current',
      'step',
    )
  })

  it('renders in Arabic with Arabic labels', async () => {
    await renderBuilder('/ar/build-your-box')

    expect(screen.getByRole('heading', { level: 1, name: 'صندوق يشبههم.' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'اختيار المحتويات' })).toBeInTheDocument()
    expect(screen.getByText('حتى 8 قطع')).toBeInTheDocument()
  })

  it('reports a damaged draft and can start over', async () => {
    localStorage.setItem(BUILDER_KEY, '{"step":9}')
    await renderBuilder()

    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved')
    await userEvent.click(screen.getAllByRole('button', { name: 'Start over' })[0])

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
