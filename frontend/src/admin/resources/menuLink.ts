import { z } from 'zod'
import type { Bilingual, Role } from '../api/types'
import { t } from '../i18n'
import type { SectionSpec } from './types'

/* A header or footer link: only its name is edited here; order and visibility are changed in the list. */
const text = z.string().trim().min(1, t.form.required).max(40, t.form.tooLong(40))

export const menuLinkSchema = z.object({
  label: z.object({ ar: text, en: text }),
}) satisfies z.ZodType<{ label: Bilingual }, { label: Bilingual }>

export const menuRoles: Role[] = ['admin']

export const menuLinkSections: SectionSpec[] = [
  { title: t.menus.name, fields: [{ type: 'bilingual', name: 'label', label: t.menus.label }] },
]
