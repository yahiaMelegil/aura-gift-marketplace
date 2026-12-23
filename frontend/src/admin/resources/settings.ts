import { z } from 'zod'
import type { Role, SettingsValues } from '../api/types'
import { t } from '../i18n'
import type { SectionSpec } from './types'

/*
 * The settings screen, described. The rules repeat the server's (SaveSettingsRequest) so a mistake shows
 * before it is sent; the server still checks everything.
 */
const words = t.settings

const bilingual = (max: number) => {
  const text = z.string().trim().min(1, t.form.required).max(max, t.form.tooLong(max))
  return z.object({ ar: text, en: text })
}
const optional = (pattern: RegExp, message: string) =>
  z
    .string()
    .trim()
    .refine((value) => value === '' || pattern.test(value), message)
const phone = optional(/^\+?[0-9 ()-]{6,20}$/, words.badPhone)
const money = z.number({ error: words.badAmount }).int().min(0).max(100_000_000, words.badAmount)

export const settingsSchema = z.object({
  platform_name: bilingual(60),
  footer_lead: bilingual(200),
  phone,
  email: z.union([z.literal(''), z.email(t.login.emailInvalid)]),
  instagram: optional(/^@?[A-Za-z0-9._]{1,30}$/, words.badHandle),
  whatsapp: phone,
  free_delivery_threshold_agorot: money,
  default_delivery_fee_agorot: money,
  // Not edited on this screen yet (stage 9); sent back as it is.
  order_notification_phone: z.string(),
}) satisfies z.ZodType<SettingsValues, SettingsValues>

export const settingsRoles: Role[] = ['admin']

export const settingsSections: SectionSpec[] = [
  {
    title: words.identity,
    fields: [
      { type: 'bilingual', name: 'platform_name', label: words.platformName },
      { type: 'bilingual', name: 'footer_lead', label: words.footerLead, multiline: true },
    ],
  },
  {
    title: words.contact,
    hint: words.contactHint,
    fields: [
      { type: 'text', name: 'phone', label: words.phone, inputType: 'tel', ltr: true },
      { type: 'text', name: 'whatsapp', label: words.whatsapp, inputType: 'tel', ltr: true },
      { type: 'text', name: 'email', label: words.email, inputType: 'email', ltr: true },
      { type: 'text', name: 'instagram', label: words.instagram, ltr: true },
    ],
  },
  {
    title: words.delivery,
    hint: words.deliveryHint,
    fields: [
      { type: 'money', name: 'free_delivery_threshold_agorot', label: words.freeFrom },
      { type: 'money', name: 'default_delivery_fee_agorot', label: words.fee },
    ],
  },
]

/** The form's part of what the server returns (the pictures are saved on their own). */
export function settingsValues(data: SettingsValues): SettingsValues {
  return Object.fromEntries(
    Object.keys(settingsSchema.shape).map((key) => [key, data[key as keyof SettingsValues]]),
  ) as unknown as SettingsValues
}
