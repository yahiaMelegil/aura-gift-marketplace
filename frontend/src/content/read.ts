/* Small readers for API answers: anything of the wrong shape reads as empty. */
import type { Bi } from '../data/catalog'

export type Json = Record<string, unknown>

export const object = (value: unknown): Json =>
  value && typeof value === 'object' ? (value as Json) : {}

export const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

export function both(value: unknown): Bi | null {
  const { ar, en } = object(value)
  return text(ar) && text(en) ? { ar: text(ar), en: text(en) } : null
}

export const address = (value: unknown) => (/^https?:\/\//.test(text(value)) ? text(value) : '')
