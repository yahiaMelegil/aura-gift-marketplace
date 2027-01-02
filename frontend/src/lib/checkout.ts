/*
 * Talking to /delivery-areas, /quotes and /orders. The server prices everything: only names (slugs), quantities
 * and what the buyer wrote are sent. Loaded by the checkout and confirmation pages only.
 */
import type { Bi } from '../data/catalog'
import { apiUrl } from '../hooks/useApiContent'
import { boxOf } from './boxSync'
import type { CartLine } from './cart'

export interface Area {
  id: number
  name: Bi
  fee_agorot: number
}

export interface Quote {
  lines: {
    type: 'product' | 'custom_box'
    name: Bi
    unit_price_agorot: number
    qty: number
    line_total_agorot: number
  }[]
  subtotal_agorot: number
  delivery_fee_agorot: number | null
  total_agorot: number
}

export interface Receipt {
  number: string
  quote: Quote
}

export interface Problem {
  line: number | null
  field: string
  reason: string
}

export class ApiFailure extends Error {
  readonly status: number
  readonly body: {
    message?: string
    code?: string
    errors?: Record<string, string[]>
    problems?: Problem[]
    quote?: Quote
  }
  /** Seconds, after a 429. */
  readonly retryAfter: number

  constructor(status: number, body: ApiFailure['body'], retryAfter = 0) {
    super(`api ${status}`)
    this.status = status
    this.body = body
    this.retryAfter = retryAfter
  }
}

/** The cart as the contract's lines. */
export function lineInputs(lines: CartLine[]) {
  return lines.map((line) => {
    const box = boxOf(line)
    if (!box) return { type: 'product', product: line.id, qty: line.qty }
    return {
      type: 'custom_box',
      qty: line.qty,
      packaging: box.packaging.id,
      items: box.items.map((item) => ({ item: item.id, qty: item.qty ?? 1 })),
      card: { style: box.card.id, to: box.card.to, from: box.card.from, message: box.card.message },
    }
  })
}

export async function call<T>(
  path: string,
  lang: string,
  options: { body?: unknown; key?: string; signal?: AbortSignal } = {},
): Promise<T> {
  const { body, key, signal } = options
  const response = await fetch(`${apiUrl()}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Accept: 'application/json',
      'Accept-Language': lang,
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(key && { 'Idempotency-Key': key }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'omit',
    signal,
  })
  const json = (await response.json().catch(() => ({}))) as { data?: T } & ApiFailure['body']
  if (!response.ok) {
    throw new ApiFailure(response.status, json, Number(response.headers.get('Retry-After')) || 0)
  }
  if (json.data === undefined) throw new ApiFailure(response.status, {})
  return json.data
}

/** As the server reads a phone: Arabic and Persian digits, spaces, dashes, dots and brackets are fine. */
export const normalizePhone = (value: string) =>
  value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/[\s\-().\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]+/g, '')

export const PHONE = /^\+?[0-9]{9,15}$/

/** A version 4 UUID. `crypto.randomUUID` is missing on a plain http address (a phone on the home network). */
export function uuid() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-')
}

const KEY_STORE = 'aura.order-key.v1'

/** FNV-1a, twice: tells one order's details from another's without keeping them. */
function fingerprint(text: string) {
  return [0x811c9dc5, 0x01000193]
    .map((seed) => {
      let hash = seed
      for (let i = 0; i < text.length; i++) {
        hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
      }
      return (hash >>> 0).toString(16)
    })
    .join('')
}

let lastKey: { hash: string; key: string } | null = null

/** The same details keep the same Idempotency-Key, also after a reload; other details get another. */
export function orderKey(body: unknown) {
  const hash = fingerprint(JSON.stringify(body))
  try {
    lastKey ??= JSON.parse(sessionStorage.getItem(KEY_STORE) ?? 'null') as typeof lastKey
  } catch {
    /* Storage is off: the key lasts as long as the page. */
  }
  if (lastKey?.hash !== hash) lastKey = { hash, key: uuid() }
  try {
    sessionStorage.setItem(KEY_STORE, JSON.stringify(lastKey))
  } catch {
    /* As above. */
  }
  return lastKey.key
}

export function forgetOrderKey() {
  lastKey = null
  try {
    sessionStorage.removeItem(KEY_STORE)
  } catch {
    /* Nothing was kept. */
  }
}

const RECEIPT_STORE = 'aura.receipt.v1'
let lastReceipt: Receipt | null = null

/** Kept for the confirmation page, for this tab only. It holds nothing personal. */
export function keepReceipt(receipt: Receipt) {
  lastReceipt = receipt
  try {
    sessionStorage.setItem(RECEIPT_STORE, JSON.stringify(receipt))
  } catch {
    /* It stays in memory. */
  }
}

export function readReceipt(): Receipt | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(RECEIPT_STORE) ?? 'null') as Receipt | null
    if (kept && typeof kept.number === 'string' && Array.isArray(kept.quote?.lines)) return kept
  } catch {
    /* Damaged or off: only what is in memory. */
  }
  return lastReceipt
}

let typed: Record<string, unknown> | null = null

/** What was typed survives a visit to the cart or the other language. In memory only, never stored. */
export function keepTyped(values: Record<string, unknown> | null) {
  typed = values
}
export const readTyped = () => typed
