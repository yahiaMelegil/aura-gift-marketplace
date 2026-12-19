// Fails the build check when what every page downloads grows past the budget (gzip, kB).
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const BUDGET = { js: 150, css: 40 }
const html = readFileSync('dist/index.html', 'utf8')
const size = (pattern) =>
  [...html.matchAll(pattern)].reduce(
    (sum, match) => sum + gzipSync(readFileSync(`dist${match[1]}`)).length / 1000,
    0,
  )

const actual = {
  js: size(/(?:src|href)="(\/assets\/[^"]+\.js)"/g),
  css: size(/href="(\/assets\/[^"]+\.css)"/g),
}
let failed = false
for (const [kind, limit] of Object.entries(BUDGET)) {
  const ok = actual[kind] > 0 && actual[kind] <= limit
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${kind}: ${actual[kind].toFixed(1)} kB of ${limit} kB`)
  failed ||= !ok
}
process.exit(failed ? 1 : 0)
