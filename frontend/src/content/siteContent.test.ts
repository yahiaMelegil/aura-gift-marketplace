import { describe, expect, it } from 'vitest'
import { builtInContent, readContent } from './siteContent'

const answer = {
  platform_name: { ar: 'أورا', en: 'AURA GIFTS' },
  footer_lead: { ar: 'سطر', en: 'Line' },
  settings: {
    phone: '+970 59 000 0000',
    email: '',
    instagram: '',
    whatsapp: '',
    free_delivery_threshold_agorot: 40_000,
    default_delivery_fee_agorot: 3050,
  },
  menus: {
    header: [
      { route_key: 'about', label: { ar: 'قصتنا', en: 'Story' } },
      // No page for it yet.
      { route_key: 'privacy', label: { ar: 'الخصوصية', en: 'Privacy' } },
    ],
    footer: [],
  },
  logo: { url: 'https://api.example.test/media/1/w480.webp', width: 480, height: 120 },
  mark_light: { url: 'javascript:alert(1)', width: 1, height: 1 },
  mark_dark: null,
}

describe('readContent', () => {
  it('reads the answer, money in shekels', () => {
    const content = readContent(answer)

    expect(content.platformName.en).toBe('AURA GIFTS')
    expect(content.rates).toEqual({ fee: 30.5, freeFrom: 400 })
    expect(content.contact.phone).toBe('+970 59 000 0000')
    expect(content.header).toEqual([
      { path: 'about', key: 'about', label: { ar: 'قصتنا', en: 'Story' } },
    ])
    expect(content.footer).toEqual([])
    expect(content.logo?.height).toBe(120)
    expect(content.markLight).toBeNull()
  })

  it.each([undefined, null, 'x', {}, { menus: 5, settings: [], platform_name: 3 }])(
    'keeps what the site is built with for %j',
    (data) => {
      expect(readContent(data)).toEqual(builtInContent())
    },
  )
})
