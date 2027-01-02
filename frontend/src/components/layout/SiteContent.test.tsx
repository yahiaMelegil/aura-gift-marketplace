import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { addToCart, removeCartLine } from '../../lib/cart'
import { I18nProvider } from '../../i18n/I18nProvider'
import { CartPage } from '../../pages/CartPage'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

const data = {
  platform_name: { ar: 'أورا', en: 'AURA GIFTS' },
  footer_lead: { ar: 'سطر جديد', en: 'A new line' },
  settings: {
    phone: '+970 59 000 0000',
    free_delivery_threshold_agorot: 40_000,
    delivery_fee_from_agorot: 3000,
  },
  menus: {
    header: [{ route_key: 'about', label: { ar: 'قصتنا', en: 'Our story' } }],
    footer: [{ route_key: 'contact', label: { ar: 'راسلنا', en: 'Write to us' } }],
  },
  logo: { url: 'http://localhost:8000/media/1/w480.webp', width: 480, height: 120 },
}

const original = globalThis.fetch
afterEach(() => {
  globalThis.fetch = original
  removeCartLine('a')
})

const answer = (status: number, body: unknown) => {
  globalThis.fetch = vi.fn(async () => new Response(JSON.stringify(body), { status }))
}

const show = (node: React.ReactNode) =>
  render(
    <MemoryRouter>
      <I18nProvider lang="en">{node}</I18nProvider>
    </MemoryRouter>,
  )

describe('content from the API', () => {
  it('fills the header, the footer and the logo', async () => {
    answer(200, { data })
    show(
      <>
        <SiteHeader />
        <SiteFooter />
      </>,
    )

    expect(await screen.findByRole('link', { name: 'Our story' })).toHaveAttribute(
      'href',
      '/en/about',
    )
    expect(screen.getByRole('link', { name: 'Write to us' })).toHaveAttribute('href', '/en/contact')
    expect(screen.getByRole('img', { name: 'AURA GIFTS' })).toHaveAttribute('src', data.logo.url)
    expect(screen.getByText('A new line')).toBeInTheDocument()
    expect(screen.getByText('Delivery from ₪30.00')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '+970 59 000 0000' })).toBeInTheDocument()
    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
  })

  it('charges delivery by the same amounts it shows', async () => {
    answer(200, { data })
    addToCart({ id: 'a', name: { ar: 'أ', en: 'A' }, price: 100 })
    show(<CartPage />)

    expect(await screen.findByText(/free from ₪400\.00/)).toBeInTheDocument()
    expect(screen.getByText('From ₪30.00')).toBeInTheDocument()
  })

  it('asks only after the page has loaded', async () => {
    answer(200, { data })
    const state = vi.spyOn(document, 'readyState', 'get').mockReturnValue('loading')
    show(<SiteFooter />)

    await new Promise((done) => setTimeout(done, 20))
    expect(globalThis.fetch).not.toHaveBeenCalled()
    state.mockReturnValue('complete')
    window.dispatchEvent(new Event('load'))

    expect(await screen.findByRole('link', { name: 'Write to us' })).toBeInTheDocument()
  })

  it('stays as built when the server fails', async () => {
    answer(500, {})
    show(
      <>
        <SiteHeader />
        <SiteFooter />
      </>,
    )

    await vi.waitFor(() => expect(globalThis.fetch).toHaveBeenCalled())
    expect(screen.getAllByRole('link', { name: 'Gift Boxes' }).length).toBeGreaterThan(0)
    expect(screen.getByText('Delivery from ₪25.00')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'AURA' })).toHaveAttribute(
      'src',
      '/brand/aura-logo-480.webp',
    )
  })
})
