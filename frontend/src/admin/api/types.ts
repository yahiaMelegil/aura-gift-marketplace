export type Role = 'admin' | 'staff'

export interface AdminUser {
  id: number
  name: string
  email: string
  role: Role
  is_active: boolean
}

export interface Session {
  token: string
  expires_at: string
  user: AdminUser
}

export interface Bilingual {
  ar: string
  en: string
}

export interface MediaImage {
  id: number
  url: string
  width: number
  height: number
}

export type BrandCollection = 'logo' | 'mark_light' | 'mark_dark'

/** What the settings form edits (docs/openapi.yaml, AdminSettings). Money is integer agorot. */
export interface SettingsValues {
  platform_name: Bilingual
  footer_lead: Bilingual
  phone: string
  email: string
  instagram: string
  whatsapp: string
  free_delivery_threshold_agorot: number
  default_delivery_fee_agorot: number
  order_notification_phone: string
}

export type AdminSettings = SettingsValues & Record<BrandCollection, MediaImage | null>

export type MenuLocation = 'header' | 'footer'

export interface MenuLink {
  id: number
  location: MenuLocation
  route_key: string
  label: Bilingual
  is_visible: boolean
  created_at: string
  updated_at: string
}
