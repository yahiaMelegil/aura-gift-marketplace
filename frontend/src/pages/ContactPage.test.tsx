import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it } from 'vitest'
import { routes } from '../app/routes'
import { siteSettings } from '../config/site'

const renderAt = (path: string) =>
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)

afterEach(() => {
  siteSettings.phone = ''
})

describe('contact page', () => {
  it('asks for the missing fields and rejects a bad email', async () => {
    renderAt('/en/contact')

    await userEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(screen.getAllByText('This field is required')).toHaveLength(3)
    expect(screen.queryByText('Your message was not sent')).not.toBeInTheDocument()

    await userEvent.type(screen.getByLabelText('Email'), 'nope')
    await userEvent.click(screen.getByRole('button', { name: 'Send message' }))
    expect(screen.getByText('Invalid email address')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
  })

  it('says plainly that nothing was sent after a valid submit', async () => {
    renderAt('/ar/contact')

    await userEvent.type(screen.getByLabelText('الاسم'), 'لينا')
    await userEvent.type(screen.getByLabelText('البريد الإلكتروني'), 'lina@example.com')
    await userEvent.type(screen.getByLabelText('رسالتك'), 'مرحبا')
    await userEvent.click(screen.getByRole('button', { name: 'أرسل الرسالة' }))

    expect(await screen.findByText('لم تُرسل رسالتك')).toBeInTheDocument()
  })

  it('hides the details card until site settings have values', () => {
    const first = renderAt('/en/contact')
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(document.body).not.toHaveTextContent(/Riyadh|\+966/)
    first.unmount()

    siteSettings.phone = '+972 2 000 0000'
    renderAt('/en/contact')
    expect(within(screen.getByRole('complementary')).getByRole('link')).toHaveAttribute(
      'href',
      'tel:+97220000000',
    )
  })
})
