import type { Bi } from '../data/catalog'
import { boxItems, cardStyles, packagings } from '../data/builder'

export const BUILDER_KEY = 'aura.builder.v1'
export const STEP_COUNT = 4
export const MAX_NAME = 40
export const MAX_MESSAGE = 240

/** The box saved inside a cart line (`configuration`). */
export type CustomBox = {
  packaging: { id: string; name: Bi; price: number }
  items: { id: string; name: Bi; price: number; qty?: number }[]
  card: { id: string; name: Bi; price: number; to: string; from: string; message: string }
}

export type BuilderDraft = {
  step: number
  pkgId: string | null
  quantities: Record<string, number>
  /** One id for each piece, in the order it was added. */
  order: string[]
  styleId: string
  to: string
  from: string
  message: string
  addedLineId: string | null
}

export const emptyDraft = (): BuilderDraft => ({
  step: 0,
  pkgId: null,
  quantities: {},
  order: [],
  styleId: cardStyles[0].id,
  to: '',
  from: '',
  message: '',
  addedLineId: null,
})

export function summarize(draft: BuilderDraft) {
  const pkg = packagings.find((option) => option.id === draft.pkgId) ?? null
  const style = cardStyles.find((option) => option.id === draft.styleId) ?? cardStyles[0]
  const items = boxItems
    .filter((item) => draft.quantities[item.id] > 0)
    .map((item) => ({ ...item, qty: draft.quantities[item.id] }))
  const used = items.reduce((sum, item) => sum + item.qty, 0)
  const capacity = pkg?.capacity ?? 0
  const total =
    (pkg?.price ?? 0) + items.reduce((sum, item) => sum + item.price * item.qty, 0) + style.price
  // A box is finished only when it is filled exactly.
  const full = !!pkg && used === capacity
  const remaining = Math.max(capacity - used, 0)
  return { pkg, style, items, used, capacity, remaining, full, total }
}

/** A step opens only when the choices before it are made: the card and the review need a full box. */
export function canOpenStep(draft: BuilderDraft, step: number) {
  const { pkg, full } = summarize(draft)
  if (step === 0) return true
  if (!pkg) return false
  return step === 1 || full
}

/** The saved order made to agree with the quantities; pieces it lacks go at the end. */
export function pieceOrder(order: unknown, quantities: Record<string, number>) {
  const left = { ...quantities }
  const result = (Array.isArray(order) ? (order as string[]) : []).filter(
    (id) => left[id] > 0 && left[id]-- > 0,
  )
  for (const [id, qty] of Object.entries(left)) for (let i = 0; i < qty; i++) result.push(id)
  return result
}

/** The order after one item's quantity changes: new pieces go last, the latest leave first. */
export function reorder(order: string[], id: string, change: number) {
  if (change >= 0) return [...order, ...Array<string>(change).fill(id)]
  const result = [...order]
  for (let i = 0; i < -change; i++) result.splice(result.lastIndexOf(id), 1)
  return result
}

const count = (ids: string[]) =>
  ids.reduce<Record<string, number>>((all, id) => ({ ...all, [id]: (all[id] ?? 0) + 1 }), {})

/** What fits a smaller box, and what has to leave it: the pieces added last. */
export function trimToCapacity(order: string[], capacity: number) {
  const kept = order.slice(0, capacity)
  return { order: kept, quantities: count(kept), removed: count(order.slice(capacity)) }
}

const isText = (value: unknown, max: number) => typeof value === 'string' && value.length <= max

/** Stored drafts are untrusted. Throws on anything the builder could not have written. */
export function parseDraft(value: unknown): BuilderDraft {
  const draft = value as BuilderDraft
  const valid =
    !!draft &&
    typeof draft === 'object' &&
    Number.isInteger(draft.step) &&
    draft.step >= 0 &&
    draft.step < STEP_COUNT &&
    (draft.pkgId === null || packagings.some((option) => option.id === draft.pkgId)) &&
    cardStyles.some((option) => option.id === draft.styleId) &&
    !!draft.quantities &&
    typeof draft.quantities === 'object' &&
    Object.entries(draft.quantities).every(
      ([id, qty]) => boxItems.some((item) => item.id === id) && Number.isInteger(qty) && qty > 0,
    ) &&
    isText(draft.to, MAX_NAME) &&
    isText(draft.from, MAX_NAME) &&
    isText(draft.message, MAX_MESSAGE) &&
    (draft.addedLineId === null || typeof draft.addedLineId === 'string')
  if (!valid) throw new Error('draft')
  const restored = { ...draft, order: pieceOrder(draft.order, draft.quantities) }
  const { pkg, used, capacity, full } = summarize(restored)
  if (used > capacity || (restored.step > 0 && !pkg)) throw new Error('draft')
  // Saved before a box had to be full: it opens at the contents, with nothing lost.
  if (restored.step > 1 && !full) return { ...restored, step: 1 }
  return restored
}
