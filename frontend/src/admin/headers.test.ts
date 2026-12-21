import { describe, expect, it } from 'vitest'
import { adminHeaders } from '../../scripts/admin-headers.mjs'
import vercel from '../../vercel.json'

type Rule = { source: string; headers: { key: string; value: string }[] }

describe('vercel.json', () => {
  const config = vercel as { headers: Rule[] }
  const expected = adminHeaders()

  it.each(['/admin', '/admin/:path*'])('sends the admin headers on %s', (source) => {
    const rule = config.headers.find((r) => r.source === source)
    expect(rule).toBeDefined()
    expect(Object.fromEntries(rule!.headers.map((h) => [h.key, h.value]))).toEqual(expected)
  })

  it('only reports for now: the policy is never enforced', () => {
    expect(expected).toHaveProperty('Content-Security-Policy-Report-Only')
    expect(expected).not.toHaveProperty('Content-Security-Policy')
  })

  it('never indexes and never caches the panel', () => {
    expect(expected['X-Robots-Tag']).toBe('noindex, nofollow')
    expect(expected['Cache-Control']).toBe('no-store')
  })

  it('lets the page call its API origin and nothing else', () => {
    expect(adminHeaders('http://localhost:8000')['Content-Security-Policy-Report-Only']).toContain(
      "connect-src 'self' http://localhost:8000;",
    )
  })
})
