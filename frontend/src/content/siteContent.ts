/*
 * The content the public site takes from the API (GET /site). Until an answer arrives, and whenever there is
 * none, the site shows what it is built with, so loading and failure never change or break a page.
 * The last good answer is kept in the browser, so a returning visitor sees it from the first paint.
 */
import { siteSettings, type SiteSettings } from '../config/site'
import type { Bi } from '../data/catalog'
import { DEFAULT_RATES, type Rates } from '../lib/cart'
import { both, object, text } from './read'

export interface ContentLink {
  path: string
  /** Null: the page's own name from the dictionary. */
  label: Bi | null
  key: 'home' | 'boxes' | 'build' | 'about' | 'contact'
}

export interface ContentImage {
  url: string
  width: number
  height: number
}

export interface SiteContent {
  platformName: Bi
  /** Null: the line from the dictionary. */
  footerLead: Bi | null
  contact: SiteSettings
  /** The tab titles of the shown pages. Null: not known, so every page is shown. */
  pageTitles: Record<string, Bi> | null
  /** The home hero's heading, which the footer repeats. Null: the dictionary's. */
  heroTitle: Bi | null
  rates: Rates
  header: ContentLink[]
  footer: ContentLink[]
  logo: ContentImage | null
  markLight: ContentImage | null
  markDark: ContentImage | null
}

/** The pages a link can point to. A key the site has no page for yet is left out. */
const PAGES: Record<string, Pick<ContentLink, 'path' | 'key'>> = {
  home: { path: '', key: 'home' },
  'gift-boxes': { path: 'gift-boxes', key: 'boxes' },
  'build-your-box': { path: 'build-your-box', key: 'build' },
  about: { path: 'about', key: 'about' },
  contact: { path: 'contact', key: 'contact' },
}

const builtIn = (routes: string[]): ContentLink[] =>
  routes.map((route) => ({ ...PAGES[route], label: null }))

export function builtInContent(): SiteContent {
  return {
    platformName: { ar: 'أورا', en: 'AURA' },
    footerLead: null,
    contact: siteSettings,
    pageTitles: null,
    heroTitle: null,
    rates: DEFAULT_RATES,
    header: builtIn(['home', 'gift-boxes', 'build-your-box', 'about', 'contact']),
    footer: builtIn(['gift-boxes', 'build-your-box', 'about', 'contact']),
    logo: null,
    markLight: null,
    markDark: null,
  }
}

function money(value: unknown, fallback: number): number {
  return Number.isInteger(value) && (value as number) >= 0 ? (value as number) / 100 : fallback
}

function image(value: unknown): ContentImage | null {
  const { url, width, height } = object(value)
  return /^https?:\/\//.test(text(url)) && Number(width) > 0 && Number(height) > 0
    ? { url: text(url), width: Number(width), height: Number(height) }
    : null
}

/** An empty list is a real answer (every link hidden); a missing one is not. */
function links(value: unknown, fallback: ContentLink[]): ContentLink[] {
  if (!Array.isArray(value)) return fallback
  return value.flatMap((item) => {
    const { route_key, label } = object(item)
    const key = text(route_key)
    return Object.hasOwn(PAGES, key) ? [{ ...PAGES[key], label: both(label) }] : []
  })
}

function titles(value: unknown): Record<string, Bi> | null {
  const entries = Object.entries(object(value)).flatMap(([key, title]) => {
    const read = both(title)
    return read ? [[key, read] as const] : []
  })
  return entries.length ? Object.fromEntries(entries) : null
}

/** Reads the `data` of GET /site field by field: anything odd keeps its built-in value. */
export function readContent(data: unknown): SiteContent {
  const base = builtInContent()
  const site = object(data)
  const settings = object(site.settings)
  const menus = object(site.menus)

  return {
    platformName: both(site.platform_name) ?? base.platformName,
    footerLead: both(site.footer_lead),
    contact: {
      phone: text(settings.phone) || base.contact.phone,
      email: text(settings.email) || base.contact.email,
      instagram: text(settings.instagram) || base.contact.instagram,
      whatsapp: text(settings.whatsapp) || base.contact.whatsapp,
    },
    rates: {
      fee: money(settings.default_delivery_fee_agorot, base.rates.fee),
      freeFrom: money(settings.free_delivery_threshold_agorot, base.rates.freeFrom),
    },
    pageTitles: titles(site.page_titles),
    heroTitle: both(site.hero_title),
    header: links(menus.header, base.header),
    footer: links(menus.footer, base.footer),
    logo: image(site.logo),
    markLight: image(site.mark_light),
    markDark: image(site.mark_dark),
  }
}
