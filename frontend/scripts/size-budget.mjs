// Fails the build check when:
//  1. what every page downloads grows past the budget (gzip, kB), or
//  2. anything from the admin panel (src/admin) leaks into a file the public site downloads, or
//  3. the admin panel itself grows past its own budget.
// It reads dist/index.html and the build manifest (dist/.vite/manifest.json).
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const BUDGET = { js: 150, css: 40 }
const ADMIN_BUDGET_JS = 300
// Both strings exist in src/admin only (admin/marker.ts and admin/admin.css).
const JS_MARKER = 'aura-admin-chunk-marker'
const CSS_MARKER = '--aura-admin-css-marker'
const ADMIN_ENTRY = 'src/admin/AdminApp.tsx'

const read = (file) => readFileSync(`dist/${file.replace(/^\//, '')}`)
const kb = (file) => gzipSync(read(file)).length / 1000
const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'))
// The content snapshot is data, not code: its words (a product text may say "admin") are not checked.
const html = readFileSync('dist/index.html', 'utf8').replace(
  /<script type="application\/json" id="aura-content">[\s\S]*?<\/script>/,
  '',
)

let failed = false
const report = (ok, text) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`)
  failed ||= !ok
}

// ---- 1. The public budget: every JS and CSS file index.html names.
const size = (pattern) => [...html.matchAll(pattern)].reduce((sum, match) => sum + kb(match[1]), 0)
const actual = {
  js: size(/(?:src|href)="(\/assets\/[^"]+\.js)"/g),
  css: size(/href="(\/assets\/[^"]+\.css)"/g),
}
for (const [kind, limit] of Object.entries(BUDGET)) {
  report(
    actual[kind] > 0 && actual[kind] <= limit,
    `${kind}: ${actual[kind].toFixed(1)} kB of ${limit} kB`,
  )
}

// ---- 2. Nothing of the admin panel in the public files.
const staticClosure = (key, seen = new Set()) => {
  if (seen.has(key) || !manifest[key]) return seen
  seen.add(key)
  for (const next of manifest[key].imports ?? []) staticClosure(next, seen)
  return seen
}
const filesOf = (keys) => {
  const js = new Set()
  const css = new Set()
  for (const key of keys) {
    js.add(manifest[key].file)
    for (const file of manifest[key].css ?? []) css.add(file)
  }
  return { js, css }
}

const adminKeys = staticClosure(ADMIN_ENTRY)
report(adminKeys.size > 0, `the build has an admin entry (${ADMIN_ENTRY})`)

const publicKeys = new Set()
for (const [key, chunk] of Object.entries(manifest)) {
  if (key === ADMIN_ENTRY) continue
  // Every other entry or chunk, followed through static imports only: if it reaches an admin-only file, that is a leak.
  if (chunk.isEntry || chunk.isDynamicEntry || chunk.file.endsWith('.js'))
    staticClosure(key, publicKeys)
}
// Files the admin entry shares with the public site (zod, forms, Dialog) are fine; admin-only ones are the entry itself.
const adminOnly = [...adminKeys].filter((key) => key === ADMIN_ENTRY || !publicKeys.has(key))
const adminFiles = filesOf(adminOnly)

const publicFiles = filesOf([...publicKeys].filter((key) => !adminOnly.includes(key)))
const leaksJs = [...publicFiles.js].filter((file) => read(file).includes(JS_MARKER))
const leaksCss = [...publicFiles.css].filter((file) => read(file).includes(CSS_MARKER))
report(
  leaksJs.length === 0,
  `no admin code in public JS${leaksJs.length ? ': ' + leaksJs.join(', ') : ''}`,
)
report(
  leaksCss.length === 0,
  `no admin styles in public CSS${leaksCss.length ? ': ' + leaksCss.join(', ') : ''}`,
)
report(
  !/admin/i.test(html),
  'index.html does not mention the admin panel (no script, preload or style of it)',
)

// The check must be looking at something: the markers are in the admin files and only there.
report(
  [...adminFiles.js].some((file) => read(file).includes(JS_MARKER)),
  'the JS marker is in the admin chunk (the leak check is not empty)',
)
report(
  [...adminFiles.css].some((file) => read(file).includes(CSS_MARKER)),
  'the CSS marker is in the admin stylesheet (the leak check is not empty)',
)

// ---- 3. The admin budget (what only the panel downloads).
const adminJs = [...adminFiles.js].reduce((sum, file) => sum + kb(file), 0)
const adminCss = [...adminFiles.css].reduce((sum, file) => sum + kb(file), 0)
report(
  adminJs > 0 && adminJs <= ADMIN_BUDGET_JS,
  `admin js: ${adminJs.toFixed(1)} kB of ${ADMIN_BUDGET_JS} kB`,
)
console.log(`info admin css: ${adminCss.toFixed(1)} kB`)

process.exit(failed ? 1 : 0)
