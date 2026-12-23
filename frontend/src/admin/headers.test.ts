import { describe, expect, it } from 'vitest'
import { adminHeaders } from '../../scripts/admin-headers.mjs'
import { vercelConfig } from '../../scripts/vercel-config.mjs'

type Rule = { source: string; headers: { key: string; value: string }[] }

describe('vercel.mjs', () => {
  const config = vercelConfig('https://api.example.test/api/v1') as { headers: Rule[] }
  const expected = adminHeaders('https://api.example.test')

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

  it('lets the page call its API origin and show its pictures, and nothing else', () => {
    const policy = adminHeaders('http://localhost:8000')['Content-Security-Policy-Report-Only']
    expect(policy).toContain("connect-src 'self' http://localhost:8000;")
    expect(policy).toContain("img-src 'self' data: blob: http://localhost:8000;")
  })

  it('names no API origin when the address is not set', () => {
    const rules = (vercelConfig(undefined) as { headers: Rule[] }).headers
    expect(rules[0].headers.at(-1)?.value).toContain("connect-src 'self';")
  })
})
