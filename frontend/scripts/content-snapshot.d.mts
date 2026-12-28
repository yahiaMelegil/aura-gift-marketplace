export const SCHEMA_VERSION: number
export const SNAPSHOT_ID: string
export interface Snapshot {
  schema_version: number
  generated_at: string
  data: {
    site: Record<string, unknown>
    products: unknown[]
    occasions: unknown[]
    builder: Record<string, unknown>
    home: Record<string, unknown>
    /** Every shown page: `pages/about` and the rest. */
    [page: `pages/${string}`]: Record<string, unknown> | undefined
  }
}
type Fetcher = (url: string, init?: RequestInit) => Promise<Response>
export function readSnapshot(html: string): Snapshot
export function takeSnapshot(options: {
  apiUrl?: string
  publishedUrl?: string
  fetcher?: Fetcher
  timeoutMs?: number
}): Promise<{ snapshot: Snapshot | null; log: string[] }>
export function toInlineJson(value: unknown): string
export function injectSnapshot(html: string, snapshot: Snapshot): string
export function contentSnapshot(options: {
  apiUrl?: string
  publishedUrl?: string
}): import('vite').Plugin
