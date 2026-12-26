import { z } from 'zod'
import { t } from '../i18n'

/** Both languages, required. */
export const words = (max: number) => {
  const text = z.string().trim().min(1, t.form.required).max(max, t.form.tooLong(max))
  return z.object({ ar: text, en: text })
}

export const slugRule = z
  .string()
  .trim()
  .min(1, t.form.required)
  .max(60, t.form.tooLong(60))
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, t.records.badSlug)
