// Response headers for /admin/*: never indexed, never cached, and a Content-Security-Policy that only reports
// for now (docs/backend-design.md, 7.4). vercel.mjs sends the same in production; a test checks it.
// `data:` in img-src is the paper grain of the shared stylesheet; a data: picture cannot run anything.
// `apiOrigin` is the origin of VITE_API_URL: the panel calls the API there and shows the uploaded pictures from it.
export function adminPolicy(apiOrigin = '') {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    `img-src 'self' data: blob:${apiOrigin ? ` ${apiOrigin}` : ''}`,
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
