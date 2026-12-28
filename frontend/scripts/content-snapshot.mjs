// The content snapshot (stage 7a): the build puts the public content into index.html, so the first paint already
// shows what the admin panel holds. Where it comes from, in this order:
//  1. the API;
//  2. the snapshot in the index.html published now, when its schema_version matches;
//  3. nothing: the site shows the content it is built with.
// No step fails the build. The data is inert JSON (application/json), never executed.
import { gzipSync } from 'node:zlib'

/** Raise it when the shape of the snapshot changes. The app has the same number (src/content/snapshot.ts). */
export const SCHEMA_VERSION = 2
export const SNAPSHOT_ID = 'aura-content'
const TIMEOUT_MS = 10_000
const BUDGET_KB = 12

const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value)

/** What each endpoint's `data` must look like to be worth keeping. The app reads it field by field again. */
const SHAPES = {
  site: (data) => isObject(data) && isObject(data.settings),
  products: Array.isArray,
  occasions: Array.isArray,
  builder: (data) =>
    isObject(data) &&
    Array.isArray(data.packagings) &&
    Array.isArray(data.items) &&
    Array.isArray(data.card_styles),
  home: (data) => isObject(data) && Array.isArray(data.sections),
}
const ENDPOINTS = Object.keys(SHAPES)
const PAGES = ['home', 'catalog', 'builder', 'about', 'contact']
const isPage = (data) => isObject(data) && Array.isArray(data.sections)

/** The pages /site says are shown. A hidden one answers 404, so it is not asked for. */
function pagesOf(site) {
  const titles = site?.page_titles
  return PAGES.filter((name) => !isObject(titles) || name in titles).map((name) => `pages/${name}`)
}

function checkData(data) {
  for (const name of ENDPOINTS)
    if (!SHAPES[name](data?.[name])) throw new Error(`${name}: unexpected shape`)
  for (const name of pagesOf(data.site))
    if (!isPage(data[name])) throw new Error(`${name}: unexpected shape`)
}

async function get(fetcher, url, accept, timeoutMs) {
  const response = await fetcher(url, {
    headers: { Accept: accept },
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response
}

/** All the endpoints or none: a snapshot never mixes two moments. */
async function fromApi(apiUrl, fetcher, timeoutMs) {
  if (!apiUrl) throw new Error('no API address (VITE_API_URL)')
  const base = apiUrl.replace(/\/+$/, '')
  const answer = async (name) => {
    try {
      const response = await get(fetcher, `${base}/${name}`, 'application/json', timeoutMs)
      return [name, (await response.json()).data]
    } catch (error) {
      throw new Error(`${name}: ${error.message}`, { cause: error })
    }
  }
  const data = Object.fromEntries(await Promise.all(ENDPOINTS.map(answer)))
  Object.assign(data, Object.fromEntries(await Promise.all(pagesOf(data.site).map(answer))))
  checkData(data)
  return { schema_version: SCHEMA_VERSION, generated_at: new Date().toISOString(), data }
}

/** The snapshot inside a published page. It keeps its own generated_at: that is how old it is. */
export function readSnapshot(html) {
  const found = new RegExp(
    `<script type="application/json" id="${SNAPSHOT_ID}">([\\s\\S]*?)</script>`,
  ).exec(html)
  if (!found) throw new Error('no snapshot in the published page')
  const snapshot = JSON.parse(found[1])
  if (snapshot?.schema_version !== SCHEMA_VERSION)
    throw new Error(
      `schema_version ${snapshot?.schema_version}, this build needs ${SCHEMA_VERSION}`,
    )
  if (!Number.isFinite(Date.parse(snapshot.generated_at))) throw new Error('no generated_at')
  checkData(snapshot.data)
  return snapshot
}

async function fromPublished(publishedUrl, fetcher, timeoutMs) {
  if (!publishedUrl) throw new Error('no published address')
  // A protected deployment answers 401 or with a sign-in page: both end here, with no snapshot.
  const response = await get(fetcher, publishedUrl, 'text/html', timeoutMs)
  return readSnapshot(await response.text())
}

/** The chain. Returns the snapshot (or null) and the lines for the build log. */
export async function takeSnapshot({
  apiUrl,
  publishedUrl,
  fetcher = fetch,
  timeoutMs = TIMEOUT_MS,
}) {
  try {
    const snapshot = await fromApi(apiUrl, fetcher, timeoutMs)
    return { snapshot, log: [`from the API, generated_at ${snapshot.generated_at}`] }
  } catch (apiError) {
    const log = [`WARNING: the API was not used (${apiError.message})`]
    try {
      const snapshot = await fromPublished(publishedUrl, fetcher, timeoutMs)
      log.push(
        `WARNING: reusing the published snapshot, generated_at ${snapshot.generated_at}. ` +
          'It may be older than the admin panel.',
      )
      return { snapshot, log }
    } catch (publishedError) {
      log.push(
        `WARNING: the published snapshot was not used (${publishedError.message})`,
        'WARNING: no snapshot. The site is built with its built-in content, which may be OLDER than what ' +
          'was published.',
      )
      return { snapshot: null, log }
    }
  }
}

const ESCAPES = { '<': '\\u003c', '>': '\\u003e', '&': '\\u0026' }

/** JSON that cannot close its script element or break a script parser, whatever the admin panel holds. */
export const toInlineJson = (value) =>
  JSON.stringify(value).replace(
    /[<>&\u2028\u2029]/g,
    (char) => ESCAPES[char] ?? `\\u${char.charCodeAt(0).toString(16)}`,
  )

const attribute = (value) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')

/** Every address of an uploaded picture in the data. */
function pictureUrls(value, found = []) {
  if (Array.isArray(value)) value.forEach((item) => pictureUrls(item, found))
  else if (isObject(value)) {
    if (typeof value.url === 'string' && /^https?:\/\//.test(value.url)) found.push(value.url)
    Object.values(value).forEach((item) => pictureUrls(item, found))
  }
  return found
}

/**
 * The page with the snapshot, a preconnect to the pictures' origin and a preload of the uploaded pictures every
 * page shows first (the logo, and the curtain's mark in place of the built-in one).
 */
export function injectSnapshot(html, snapshot) {
  const origins = new Set(
    pictureUrls(snapshot.data).flatMap((url) => {
      try {
        return [new URL(url).origin]
      } catch {
        return []
      }
    }),
  )
  const head = [...origins].map((origin) => `<link rel="preconnect" href="${attribute(origin)}" />`)
  const { logo, mark_light: mark } = snapshot.data.site
  const preload = (url) => `<link rel="preload" as="image" href="${attribute(url)}" />`
  let page = html
  if (typeof logo?.url === 'string') head.push(preload(logo.url))
  if (typeof mark?.url === 'string') {
    head.push(preload(mark.url))
    page = page.replace(
      /\s*<link rel="preload" as="image" href="[^"]*aura-mark-light[^"]*" \/>/,
      '',
    )
  }
  const script = `<script type="application/json" id="${SNAPSHOT_ID}">${toInlineJson(snapshot)}</script>`
  // Functions as replacements: the content may hold `$`.
  return page
    .replace('</head>', () => `${head.map((tag) => `  ${tag}\n  `).join('')}</head>`)
    .replace('</body>', () => `  ${script}\n  </body>`)
}

/** The Vite plugin: build only, the dev server shows the built-in content and asks the API. */
export function contentSnapshot({ apiUrl, publishedUrl }) {
  return {
    name: 'aura-content-snapshot',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      async handler(html) {
        const { snapshot, log } = await takeSnapshot({ apiUrl, publishedUrl })
        for (const line of log) console.log(`\n[content snapshot] ${line}`)
        if (!snapshot) return html
        const size = gzipSync(toInlineJson(snapshot)).length / 1000
        console.log(
          `[content snapshot] ${size.toFixed(1)} kB gzip` +
            (size > BUDGET_KB ? `  WARNING: over the ${BUDGET_KB} kB budget` : ''),
        )
        return injectSnapshot(html, snapshot)
      },
    },
  }
}
