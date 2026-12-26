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

export interface Occasion {
  id: number
  slug: string
  name: Bilingual
  is_visible: boolean
  show_on_home: boolean
  created_at: string
  updated_at: string
}

export interface Product {
  id: number
  slug: string
  name: Bilingual
  description: Bilingual
  /** Integer agorot. */
  price_agorot: number
  badge: Bilingual | null
  brand: Bilingual | null
  contents: Bilingual[]
  is_available: boolean
  occasion_ids: number[]
  is_visible: boolean
  /** 1 to 3 on the home page, otherwise null. */
  featured_position: number | null
  media: { gallery: MediaImage[] }
  created_at: string
  updated_at: string
}

/** What the box form sends (docs/openapi.yaml, ProductsInput). */
export type ProductInput = Pick<
  Product,
  | 'slug'
  | 'name'
  | 'description'
  | 'price_agorot'
  | 'badge'
  | 'brand'
  | 'contents'
  | 'is_available'
  | 'occasion_ids'
  | 'is_visible'
> & { updated_at?: string }

export type OccasionInput = Pick<Occasion, 'slug' | 'name' | 'is_visible' | 'show_on_home'> & {
  updated_at?: string
}
