import type { Bi } from '../data/catalog'
import { builtInBuilder, type BuilderCatalog } from '../content/builderContent'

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
  /** The cart line this box is being completed for; adding it takes that line's place. */
  replaces?: string
}

export const emptyDraft = (): BuilderDraft => ({
  step: 0,
  pkgId: null,
  quantities: {},
  order: [],
  styleId: builtInBuilder.cardStyles[0].id,
  to: '',
  from: '',
  message: '',
  addedLineId: null,
})

/** How much of a box's capacity these pieces take: each counts its slots, as the server does. */
const slotsIn = (quantities: Record<string, number>, catalog: BuilderCatalog) =>
  catalog.items.reduce((sum, item) => sum + item.slots * (quantities[item.id] ?? 0), 0)

export function summarize(draft: BuilderDraft, catalog = builtInBuilder) {
  const pkg = catalog.packagings.find((option) => option.id === draft.pkgId) ?? null
  const style =
    catalog.cardStyles.find((option) => option.id === draft.styleId) ?? catalog.cardStyles[0]
  const items = catalog.items
    .filter((item) => draft.quantities[item.id] > 0)
    .map((item) => ({ ...item, qty: draft.quantities[item.id] }))
  const pieces = items.reduce((sum, item) => sum + item.qty, 0)
  const used = slotsIn(draft.quantities, catalog)
  const capacity = pkg?.capacity ?? 0
  const total =
    (pkg?.price ?? 0) + items.reduce((sum, item) => sum + item.price * item.qty, 0) + style.price
  // A box is finished only when it is filled exactly (the server's rule: slots x quantity = capacity).
  const full = !!pkg && used === capacity
  const remaining = Math.max(capacity - used, 0)
  return { pkg, style, items, pieces, used, capacity, remaining, full, total }
}

/** A step opens only when the choices before it are made: the card and the review need a full box. */
export function canOpenStep(draft: BuilderDraft, step: number, catalog = builtInBuilder) {
  const { pkg, full } = summarize(draft, catalog)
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

/** What fits a smaller box, and what has to leave it: whole pieces, the ones added last first. */
export function trimToCapacity(order: string[], capacity: number, catalog = builtInBuilder) {
  const kept = [...order]
  while (kept.length && slotsIn(count(kept), catalog) > capacity) kept.pop()
  return { order: kept, quantities: count(kept), removed: count(order.slice(kept.length)) }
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
    (draft.pkgId === null || typeof draft.pkgId === 'string') &&
    typeof draft.styleId === 'string' &&
    !!draft.quantities &&
    typeof draft.quantities === 'object' &&
    Object.values(draft.quantities).every((qty) => Number.isInteger(qty) && qty > 0 && qty <= 99) &&
    isText(draft.to, MAX_NAME) &&
    isText(draft.from, MAX_NAME) &&
    isText(draft.message, MAX_MESSAGE) &&
    (draft.addedLineId === null || typeof draft.addedLineId === 'string') &&
    (draft.replaces === undefined || typeof draft.replaces === 'string')
  if (!valid) throw new Error('draft')
  return { ...draft, order: pieceOrder(draft.order, draft.quantities) }
}

/**
 * The draft as it can be built from what is offered now. What is hidden, sold out or no longer fits is left
 * out (`dropped`), and the step goes back to where a choice is missing. The stored draft is not touched.
 */
export function fitDraft(stored: BuilderDraft, catalog: BuilderCatalog) {
  const offered = new Set(catalog.items.filter((item) => item.available).map((item) => item.id))
  const pkg = catalog.packagings.find((option) => option.id === stored.pkgId)
  const style = catalog.cardStyles.find((option) => option.id === stored.styleId)
  const listed = stored.order.filter((id) => offered.has(id))
  const { order, quantities } = pkg
    ? trimToCapacity(listed, pkg.capacity, catalog)
    : { order: listed, quantities: count(listed) }
  const dropped = order.length < stored.order.length || (stored.pkgId !== null && !pkg) || !style
  const draft: BuilderDraft = {
    ...stored,
    pkgId: pkg?.id ?? null,
    styleId: style?.id ?? catalog.cardStyles[0].id,
    order,
    quantities,
  }
  if (!pkg) draft.step = 0
  else if (draft.step > 1 && !summarize(draft, catalog).full) draft.step = 1
  return { draft, dropped }
}
