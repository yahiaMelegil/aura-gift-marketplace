import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { siteSettings } from '../../config/site'
import { I18nProvider } from '../../i18n/I18nProvider'
import { SiteFooter } from './SiteFooter'

const renderFooter = () =>
  render(
    <MemoryRouter>
      <I18nProvider lang="en">
        <SiteFooter />
      </I18nProvider>
    </MemoryRouter>,
  )

const empty = { ...siteSettings }
afterEach(() => {
  Object.assign(siteSettings, empty)
})

describe('footer contact details', () => {
  it('shows nothing while the settings are empty', () => {
    renderFooter()

    const links = screen.getAllByRole('link').map((link) => link.getAttribute('href'))
    expect(links.filter((href) => /^(tel|mailto|https):/.test(href ?? ''))).toEqual([])
  })

  it('shows only the filled values', () => {
    siteSettings.email = 'shop@example.com'
    renderFooter()

    expect(screen.getByRole('link', { name: 'shop@example.com' })).toHaveAttribute(
      'href',
      'mailto:shop@example.com',
    )
    expect(document.querySelector('a[href^="tel:"]')).toBeNull()
  })
})
