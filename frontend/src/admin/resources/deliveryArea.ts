import { z } from 'zod'
import type { DeliveryArea, DeliveryAreaInput, Role } from '../api/types'
import { t } from '../i18n'
import { words } from './rules'
import type { SectionSpec } from './types'

/* A delivery area, described. The rules repeat the server's (SaveDeliveryAreaRequest). */
const text = t['delivery-areas']

export const AREAS_KEY = ['admin', 'delivery-areas']
export const areaRoles: Role[] = ['admin']

export const areaSchema = z.object({
  name: words(60),
  fee_agorot: z
    .number({ error: t.settings.badAmount })
    .int()
    .min(0)
    .max(100_000_000, t.settings.badAmount),
  is_active: z.boolean(),
}) satisfies z.ZodType<DeliveryAreaInput, DeliveryAreaInput>

export const areaSections: SectionSpec[] = [
  {
    title: text.name,
    hint: text.feeHint,
    fields: [
      { type: 'bilingual', name: 'name', label: text.name },
      { type: 'money', name: 'fee_agorot', label: text.fee },
    ],
  },
  { title: text.state, fields: [{ type: 'checkbox', name: 'is_active', label: text.visible }] },
]

export const areaValues = ({ name, fee_agorot, is_active }: DeliveryArea): DeliveryAreaInput => ({
  name,
  fee_agorot,
  is_active,
})
