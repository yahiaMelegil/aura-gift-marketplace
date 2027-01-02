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

describe('footer content', () => {
  it('takes the delivery chips from the cart rules and links the pages as tags', () => {
    renderFooter()

    expect(screen.getByText('Delivery from ₪25.00')).toBeInTheDocument()
    expect(screen.getByText('Free delivery on orders from ₪500.00')).toBeInTheDocument()
    expect(screen.getByText('Cash on delivery')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Gift Boxes' })).toHaveAttribute(
      'href',
      '/en/gift-boxes',
    )
    expect(screen.getByRole('link', { name: 'Build a Box' })).toHaveAttribute(
      'href',
      '/en/build-your-box',
    )
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/en/about')
    expect(screen.getByRole('link', { name: 'Contact' })).toHaveAttribute('href', '/en/contact')
    expect(screen.getByRole('button', { name: 'Back to top' })).toBeInTheDocument()
  })
})

describe('footer envelope', () => {
  it('names the house in capitals and builds up only when armed', () => {
    renderFooter()

    expect(screen.getByText('AURA', { selector: '.sr-only' })).toBeInTheDocument()
    expect(document.querySelectorAll('.footer-letter')).toHaveLength(4)
    expect(screen.getByText('أورا')).toHaveAttribute('lang', 'ar')
    // The seal carries the monogram file, as a decorative picture.
    expect(document.querySelector('.footer-seal img')).toHaveAttribute(
      'src',
      '/brand/aura-mark.svg',
    )
    // Content is visible unless the script armed the build-up (never for reduced motion / jsdom).
    expect(document.querySelector('footer')).not.toHaveAttribute('data-build')
    expect(screen.getByText(/© \d{4} AURA/)).toBeInTheDocument()
  })
})
