// The Vercel project settings (used by vercel.mjs). Built in code because the Content-Security-Policy of /admin
// names the API's origin, which is a setting (VITE_API_URL) and not part of the repository.
import { adminHeaders } from './admin-headers.mjs'

export function vercelConfig(apiUrl) {
  const origin = apiUrl ? new URL(apiUrl).origin : ''
  const headers = Object.entries(adminHeaders(origin)).map(([key, value]) => ({ key, value }))

  return {
    ignoreCommand: 'sh scripts/vercel-ignore.sh',
    rewrites: [{ source: '/(.*)', destination: '/index.html' }],
    headers: ['/admin/:path*', '/admin'].map((source) => ({ source, headers })),
  }
}
