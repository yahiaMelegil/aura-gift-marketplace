// The content snapshot (stage 7a): the build puts the public content into index.html, so the first paint already
// shows what the admin panel holds. Where it comes from, in this order:
//  1. the API;
//  2. the snapshot in the index.html published now, when its schema_version matches;
//  3. nothing: the site shows the content it is built with.
// No step fails the build. The data is inert JSON (application/json), never executed.
/** Raise it when the shape of the snapshot changes. The app has the same number (src/content/snapshot.ts). */
export const SCHEMA_VERSION = 1
export const SNAPSHOT_ID = 'aura-content'
const TIMEOUT_MS = 10_000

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
}
const ENDPOINTS = Object.keys(SHAPES)

function checkData(data) {
  for (const name of ENDPOINTS)
    if (!SHAPES[name](data?.[name])) throw new Error(`${name}: unexpected shape`)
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
  const answers = await Promise.all(
    ENDPOINTS.map(async (name) => {
      try {
        const response = await get(fetcher, `${base}/${name}`, 'application/json', timeoutMs)
        return [name, (await response.json()).data]
      } catch (error) {
        throw new Error(`${name}: ${error.message}`, { cause: error })
      }
    }),
  )
  const data = Object.fromEntries(answers)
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
        return html
      },
    },
  }
}
