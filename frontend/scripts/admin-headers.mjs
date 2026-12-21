// Response headers for /admin/*: never indexed, never cached, and a Content-Security-Policy that only reports
// for now (docs/backend-design.md, 7.4). The same list is in vercel.json for production; a test keeps them equal.
// `apiOrigin` is where the browser may call the API; production adds it once the backend has an address (Issue #89).
export function adminPolicy(apiOrigin = '') {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' blob:",
    "font-src 'self'",
    `connect-src 'self'${apiOrigin ? ` ${apiOrigin}` : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

export function adminHeaders(apiOrigin = '') {
  return {
    'X-Robots-Tag': 'noindex, nofollow',
    'Cache-Control': 'no-store',
    'Content-Security-Policy-Report-Only': adminPolicy(apiOrigin),
  }
}
