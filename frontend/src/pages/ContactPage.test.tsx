import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import { routes } from '../app/routes'
import { siteSettings } from '../config/site'

/** The pages load on demand, so the helper waits until the page is there. */
const renderAt = async (path: string) => {
  const view = render(
    <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />,
  )
  await screen.findByRole('heading', { level: 1 })
  return view
}

afterEach(() => {
  siteSettings.phone = ''
})

describe('contact page', () => {
  it('asks for the missing fields and rejects a bad email', async () => {
    await renderAt('/en/contact')

    await userEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(screen.getAllByText('This field is required')).toHaveLength(3)
    expect(screen.queryByText('Your message was not sent')).not.toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Email'), 'nope')
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(screen.getByText('Invalid email address')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('says before any submit that sending is not available, with a special request as default', async () => {
    await renderAt('/en/contact')

    expect(screen.getByRole('button', { name: 'Send message' })).toHaveAccessibleDescription(
      'Sending is not available in this version.',
    )
    expect(screen.getByLabelText('Topic')).toHaveValue('Special request')
    expect(screen.getByLabelText('Email')).toHaveAttribute('dir', 'ltr')
    expect(screen.getByLabelText('Phone number')).toHaveAttribute('autocomplete', 'tel')
  })

  it('keeps what was typed, with another topic and a long message', async () => {
    await renderAt('/en/contact')
    const long = 'word '.repeat(400).trim()

    await userEvent.type(screen.getByLabelText('Name'), 'Lina')
    await userEvent.type(screen.getByLabelText('Email'), 'lina@example.com')
    await userEvent.selectOptions(screen.getByLabelText('Topic'), 'Corporate gifting')
    await userEvent.click(screen.getByLabelText('Your message'))
    await userEvent.paste(long)
    // Keyboard only: Tab from the message reaches the button, Enter submits.
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Send message' })).toHaveFocus()
    await userEvent.keyboard('{Enter}')

    expect(await screen.findByText('Your message was not sent')).toBeInTheDocument()
    expect(screen.getByLabelText('Your message')).toHaveValue(long)
    expect(screen.getByLabelText('Topic')).toHaveValue('Corporate gifting')
  })

  it('says plainly that nothing was sent after a valid submit', async () => {
    await renderAt('/ar/contact')

    await userEvent.type(screen.getByLabelText('الاسم'), 'لينا')
    await userEvent.type(screen.getByLabelText('البريد الإلكتروني'), 'lina@example.com')
    await userEvent.type(screen.getByLabelText('رسالتك'), 'مرحبا')
    await userEvent.click(screen.getByRole('button', { name: 'أرسل الرسالة' }))

    expect(await screen.findByText('لم تُرسل رسالتك')).toBeInTheDocument()
  })

  it('hides the details card until site settings have values', async () => {
    const first = await renderAt('/en/contact')
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/Riyadh|\+966/)
    first.unmount()

    siteSettings.phone = '+972 2 000 0000'
    await renderAt('/en/contact')
    expect(within(screen.getByRole('complementary')).getByRole('link')).toHaveAttribute(
      'href',
      'tel:+97220000000',
    )
  })
})
