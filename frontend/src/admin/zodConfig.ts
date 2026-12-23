import { z } from 'zod'

// Zod otherwise tries `new Function` to speed up parsing, which the panel's Content-Security-Policy refuses.
z.config({ jitless: true })
