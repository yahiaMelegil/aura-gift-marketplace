/*
 * The content put into index.html when the site was built (scripts/content-snapshot.mjs). The first paint shows
 * it; the API is still asked afterwards, and the cart never changes because of it.
 */
import { object, text } from './read'

export const SCHEMA_VERSION = 2
export const SNAPSHOT_ID = 'aura-content'

export type SnapshotName =
  'site' | 'products' | 'occasions' | 'builder' | 'home' | `pages/${string}`

/** One endpoint's `data` and when it was taken; undefined when the page carries no usable snapshot. */
export function snapshotOf(name: SnapshotName): { data: unknown; takenAt: number } | undefined {
  try {
    const snapshot = object(JSON.parse(document.getElementById(SNAPSHOT_ID)?.textContent ?? 'null'))
    const data = object(snapshot.data)[name]
    const takenAt = Date.parse(text(snapshot.generated_at))
    if (snapshot.schema_version !== SCHEMA_VERSION || data === undefined || !takenAt) return
    return { data, takenAt }
  } catch {
    return
  }
}
