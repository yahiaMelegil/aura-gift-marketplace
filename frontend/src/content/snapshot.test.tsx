/* The build's content snapshot: how it is taken, put into the page and read by the site. */
import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  injectSnapshot,
  readSnapshot,
  SCHEMA_VERSION as BUILD_VERSION,
  SNAPSHOT_ID as BUILD_ID,
  takeSnapshot,
  toInlineJson,
  type Snapshot,
} from '../../scripts/content-snapshot.mjs'
import { routes } from '../app/routes'
import { SCHEMA_VERSION, SNAPSHOT_ID, snapshotOf } from './snapshot'

const API = 'http://api.test/api/v1'
const SITE = 'https://shop.test/'
const PAGE = `<html>
  <head>
    <link rel="preload" as="image" href="/brand/aura-mark-light.svg" />
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`

const data: Snapshot['data'] = {
  site: { platform_name: { ar: 'متجر', en: 'Shop' }, settings: {} },
  products: [],
  occasions: [],
  builder: { packagings: [], items: [], card_styles: [] },
  home: { sections: [] },
  'pages/home': { sections: [] },
  'pages/catalog': { sections: [] },
  'pages/builder': { sections: [] },
  'pages/about': { sections: [] },
  'pages/contact': { sections: [] },
}
const snapshot = (patch: Partial<Snapshot> = {}): Snapshot => ({
  schema_version: SCHEMA_VERSION,
  generated_at: '2026-01-01T00:00:00.000Z',
  data,
  ...patch,
})

const api = (url: string) =>
  new Response(JSON.stringify({ data: data[url.slice(API.length + 1) as keyof Snapshot['data']] }))

/** A server where the API and the published page behave as said. */
const server = (answers: { api?: (url: string) => Response; page?: () => Response }) =>
  vi.fn(async (url: string) => {
    const answer = url.startsWith(API) ? answers.api?.(url) : answers.page?.()
    if (!answer) throw new Error('connection refused')
    return answer
  })

const take = (fetcher: ReturnType<typeof server>) =>
  takeSnapshot({ apiUrl: API, publishedUrl: SITE, fetcher })

const published = (value = snapshot()) => new Response(injectSnapshot(PAGE, value))

describe('the chain: API, published snapshot, built-in content', () => {
  it('takes the API’s answers and dates them', async () => {
    const { snapshot: taken, log } = await take(server({ api, page: published }))
    expect(taken).toMatchObject({ schema_version: SCHEMA_VERSION, data })
    expect(Date.parse(taken!.generated_at)).toBeGreaterThan(Date.parse('2026-06-01'))
    expect(log.join()).toContain(`generated_at ${taken!.generated_at}`)
  })

  it('does not ask for a hidden page', async () => {
    const site = { settings: {}, page_titles: { home: {}, catalog: {}, builder: {}, contact: {} } }
    const fetcher = server({
      api: (url) =>
        url.endsWith('/site') ? new Response(JSON.stringify({ data: site })) : api(url),
    })

    const { snapshot: taken } = await take(fetcher)

    expect(fetcher.mock.calls.map(([url]) => url)).not.toContain(`${API}/pages/about`)
    expect(taken!.data).toHaveProperty(['pages/contact'])
    expect(taken!.data).not.toHaveProperty(['pages/about'])
  })

  it.each([
    ['the API is down', undefined, 'connection refused'],
    ['the API answers an error', () => new Response('', { status: 503 }), 'HTTP 503'],
    ['the API answers something else', () => new Response('<html>'), 'site:'],
    ['one list is not a list', () => new Response('{"data":{"settings":{}}}'), 'unexpected shape'],
  ])('reuses the published snapshot with its own date when %s', async (_, answer, reason) => {
    const { snapshot: taken, log } = await take(server({ api: answer, page: published }))
    expect(taken).toEqual(snapshot())
    expect(log[0]).toContain(reason)
    expect(log[1]).toContain('generated_at 2026-01-01T00:00:00.000Z')
  })

  it.each([
    ['is down', undefined, 'connection refused'],
    ['is protected', () => new Response('', { status: 401 }), 'HTTP 401'],
    ['is a sign-in page', () => new Response('<html>Log in</html>'), 'no snapshot'],
    ['has broken JSON', () => new Response(PAGE + brokenScript), 'JSON'],
    [
      'has another schema_version',
      () => published(snapshot({ schema_version: SCHEMA_VERSION + 1 })),
      'schema_version',
    ],
  ])('goes on without a snapshot, and warns, when the site %s', async (_, page, reason) => {
    const { snapshot: taken, log } = await take(server({ page }))
    expect(taken).toBeNull()
    expect(log[1]).toContain(reason)
    expect(log[2]).toContain('may be OLDER')
  })

  it('does not wait for a server that never answers', async () => {
    const hangs = (_: string, init?: RequestInit) =>
      new Promise<Response>((_, reject) =>
        init!.signal!.addEventListener('abort', () => reject(new Error('timed out'))),
      )
    const result = await takeSnapshot({
      apiUrl: API,
      publishedUrl: SITE,
      fetcher: hangs,
      timeoutMs: 20,
    })
    expect(result.snapshot).toBeNull()
  })

  it('goes on without any address (CI)', async () => {
    const result = await takeSnapshot({ fetcher: server({}) })
    expect(result.snapshot).toBeNull()
    expect(result.log[0]).toContain('no API address')
  })
})

const brokenScript = `<script type="application/json" id="${SNAPSHOT_ID}">{"data"</script>`

describe('putting it into the page', () => {
  const nasty = '</script><script>alert(1)</script> <!-- & > \u2028 \u2029 $& $1'

  it('escapes what could end the element, and loses nothing', () => {
    const json = toInlineJson({ text: nasty })
    expect(json).not.toMatch(/[<>&\u2028\u2029]/)
    expect(json).toContain('\\u2028')
    expect(JSON.parse(json)).toEqual({ text: nasty })

    const value = snapshot({ data: { ...data, products: [nasty] } })
    const html = injectSnapshot(PAGE, value)
    expect(html.match(/<\/script>/g)).toHaveLength(1)
    expect(readSnapshot(html)).toEqual(value)
  })

  it('leaves the page’s own preload alone while nothing is uploaded', () => {
    const html = injectSnapshot(PAGE, snapshot())
    expect(html).toContain('/brand/aura-mark-light.svg')
    expect(html).not.toContain('preconnect')
  })

  it('preconnects to the pictures’ origin and preloads the uploaded logo and mark', () => {
    const picture = (name: string) => ({ url: `http://media.test/storage/${name}` })
    const site = { ...data.site, logo: picture('logo.webp'), mark_light: picture('mark.png') }
    const html = injectSnapshot(PAGE, snapshot({ data: { ...data, site } }))

    expect(html.match(/rel="preconnect" href="http:\/\/media.test"/g)).toHaveLength(1)
    expect(html).toContain('as="image" href="http://media.test/storage/logo.webp"')
    expect(html).toContain('as="image" href="http://media.test/storage/mark.png"')
    expect(html).not.toContain('aura-mark-light.svg')
  })
})

describe('the site reading it', () => {
  const insert = (value: unknown) => {
    const script = document.createElement('script')
    script.type = 'application/json'
    script.id = SNAPSHOT_ID
    script.textContent = toInlineJson(value)
    document.body.append(script)
  }
  afterEach(() => document.getElementById(SNAPSHOT_ID)?.remove())

  const header = async () => {
    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/en'] })} />)
    return screen.findByRole('banner')
  }
  const logoName = async () =>
    (await header()).querySelector('a[aria-label="Home"] img')?.getAttribute('alt')

  it('uses the same name and version as the build', () => {
    expect([SCHEMA_VERSION, SNAPSHOT_ID]).toEqual([BUILD_VERSION, BUILD_ID])
  })

  it('shows it at the first paint, before any answer', async () => {
    insert(snapshot())
    expect(await logoName()).toBe('Shop')
  })

  it('ignores another schema_version', async () => {
    insert(snapshot({ schema_version: SCHEMA_VERSION + 1 }))
    expect(snapshotOf('site')).toBeUndefined()
    expect(await logoName()).toBe('AURA')
  })

  it.each([
    ['newer than it', Date.parse('2026-02-01'), 'Kept'],
    ['older than it', Date.parse('2025-12-01'), 'Shop'],
  ])('shows the remembered answer only when it is %s', async (_, at, expected) => {
    insert(snapshot())
    localStorage.setItem(
      'aura.site.v1',
      JSON.stringify({ platform_name: { ar: 'محفوظ', en: 'Kept' } }),
    )
    localStorage.setItem('aura.site.v1.at', String(at))
    expect(await logoName()).toBe(expected)
  })
})
