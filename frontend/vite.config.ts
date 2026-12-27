import { availableParallelism } from 'node:os'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { adminHeaders } from './scripts/admin-headers.mjs'
import { contentSnapshot } from './scripts/content-snapshot.mjs'

/** Sends the /admin headers from the dev and preview servers too (production gets them from vercel.json). */
function adminResponseHeaders(apiUrl: string): Plugin {
  const origin = apiUrl ? new URL(apiUrl).origin : ''
  const middleware: import('vite').Connect.NextHandleFunction = (req, res, next) => {
    if (req.url === '/admin' || req.url?.startsWith('/admin/')) {
      for (const [name, value] of Object.entries(adminHeaders(origin))) res.setHeader(name, value)
    }
    next()
  }
  return {
    name: 'aura-admin-headers',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  }
}

/** The addresses the content snapshot is taken from (docs/deploy.md). */
function snapshotSources(apiUrl: string | undefined) {
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return {
    apiUrl: process.env.SNAPSHOT_API_URL || apiUrl,
    publishedUrl:
      process.env.SNAPSHOT_PUBLISHED_URL || (production ? `https://${production}/` : undefined),
  }
}

export default defineConfig(({ mode }) => {
  const apiUrl: string | undefined = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL
  return {
    plugins: [
      react(),
      tailwindcss(),
      adminResponseHeaders(apiUrl ?? 'http://localhost:8000'),
      contentSnapshot(snapshotSources(apiUrl)),
    ],
    // scripts/size-budget.mjs reads the manifest to tell which files the public site and the admin panel download.
    build: { manifest: true },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      // One jsdom per core slows every test down enough to time out on a laptop. Half the cores is
      // faster overall here (#59). The longer timeout is only a margin for a busy machine.
      maxWorkers: Math.max(1, Math.floor(availableParallelism() / 2)),
      testTimeout: 10_000,
    },
  }
})
