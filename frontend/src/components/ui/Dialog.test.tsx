import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { Dialog } from './Dialog'

function Example() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Dialog
        open={open}
        title="Are you sure?"
        onClose={() => setOpen(false)}
        actions={
          <>
            <button type="button" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="button">Do it</button>
          </>
        }
      >
        <p>This changes your box.</p>
      </Dialog>
    </>
  )
}

const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

describe('dialog', () => {
  it('is a named modal on the body that takes the focus and locks the page', async () => {
    const { container } = render(<Example />)
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    const dialog = screen.getByRole('dialog', { name: 'Are you sure?' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveAccessibleDescription('This changes your box.')
    expect(container.contains(dialog)).toBe(false)
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('keeps Tab inside, in both directions', async () => {
    render(<Example />)
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))

    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Do it' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await userEvent.tab({ shift: true })
    expect(screen.getByRole('button', { name: 'Do it' })).toHaveFocus()
  })

  it('closes on Esc and gives the focus back', async () => {
    render(<Example />)
    const opener = screen.getByRole('button', { name: 'Open' })
    await userEvent.click(opener)
    await userEvent.keyboard('{Escape}')

    await gone()
    expect(opener).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
  })
})
