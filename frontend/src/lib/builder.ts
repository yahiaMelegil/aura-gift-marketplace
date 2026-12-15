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
  return { pkg, style, items, used, capacity, total }
}

/** A step opens only when the choices before it are made. */
export function canOpenStep(draft: BuilderDraft, step: number) {
  const { pkg, used } = summarize(draft)
  if (step === 0) return true
  if (!pkg) return false
  return step === 1 || used > 0
}

/** A smaller box keeps the earliest chosen pieces. */
export function fitQuantities(quantities: Record<string, number>, capacity: number) {
  const result: Record<string, number> = {}
  let remaining = capacity
  for (const [id, qty] of Object.entries(quantities)) {
    const kept = Math.min(qty, remaining)
    if (kept > 0) result[id] = kept
    remaining -= kept
  }
  return result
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
  const { used, capacity } = summarize(draft)
  if (used > capacity || !canOpenStep(draft, draft.step)) throw new Error('draft')
  return draft
}
