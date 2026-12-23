// Vercel reads this file when it builds (instead of vercel.json). See docs/deploy.md.
import { vercelConfig } from './scripts/vercel-config.mjs'

export const config = vercelConfig(process.env.VITE_API_URL)
