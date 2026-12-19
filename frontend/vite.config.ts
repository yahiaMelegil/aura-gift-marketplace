import { availableParallelism } from 'node:os'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // One jsdom per core slows every test down enough to time out on a laptop. Half the cores is
    // faster overall here (#59). The longer timeout is only a margin for a busy machine.
    maxWorkers: Math.max(1, Math.floor(availableParallelism() / 2)),
    testTimeout: 10_000,
  },
})
