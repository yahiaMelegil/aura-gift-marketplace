import { z } from 'zod'
import type { Occasion, OccasionInput, Role } from '../api/types'
import { t } from '../i18n'
import { slugRule, words } from './rules'
import type { SectionSpec } from './types'

/* An occasion, described. The rules repeat the server's (SaveOccasionRequest). */
export const occasionSchema = z.object({
  slug: slugRule,
  name: words(40),
  is_visible: z.boolean(),
  show_on_home: z.boolean(),
}) satisfies z.ZodType<OccasionInput, OccasionInput>

export const occasionRoles: Role[] = ['admin']

export const occasionSections: SectionSpec[] = [
  {
    title: t.records.name,
    fields: [
      { type: 'bilingual', name: 'name', label: t.records.name },
      {
        type: 'text',
        name: 'slug',
        label: t.records.slug,
        ltr: true,
        setOnce: true,
        hint: t.records.slugHint,
      },
    ],
  },
  {
    title: t.products.state,
    fields: [
      { type: 'checkbox', name: 'is_visible', label: t.occasions.visible },
      { type: 'checkbox', name: 'show_on_home', label: t.occasions.showOnHome },
    ],
  },
]

export const newOccasion: OccasionInput = {
  slug: '',
  name: { ar: '', en: '' },
  is_visible: true,
  show_on_home: true,
}

/** The form's part of a stored record. */
export const occasionValues = ({
  slug,
  name,
  is_visible,
  show_on_home,
}: Occasion): OccasionInput => ({ slug, name, is_visible, show_on_home })
