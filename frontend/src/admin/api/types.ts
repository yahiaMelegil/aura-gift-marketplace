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

interface BuilderRecord {
  id: number
  slug: string
  name: Bilingual
  /** Integer agorot. */
  price_agorot: number
  is_visible: boolean
  /** One list per collection; empty while nothing is uploaded. */
  media: Record<string, MediaImage[]>
  created_at: string
  updated_at: string
}

export interface Packaging extends BuilderRecord {
  description: Bilingual
  /** In slots. */
  capacity: number
}

export interface BoxItem extends BuilderRecord {
  kind: Bilingual | null
  slots: number
  is_available: boolean
}

export interface TextArea {
  top: number
  right: number
  bottom: number
  left: number
}

export interface CardStyle extends BuilderRecord {
  bg_color: string
  ink_color: string
  /** The margins of the writing on the preview, in percent. */
  text_area: TextArea
}

export type BuilderOption = Packaging | BoxItem | CardStyle

export type PageKey =
  'home' | 'catalog' | 'builder' | 'about' | 'contact' | 'privacy' | 'terms' | 'returns'

export type Media = Record<string, MediaImage[]>

export interface PageBlock {
  type: 'heading' | 'paragraph' | 'list'
  text: Bilingual
}

export interface PageRecord {
  id: number
  key: PageKey
  title: Bilingual
  lead: Bilingual | null
  blocks: PageBlock[]
  seo_title: Bilingual | null
  seo_description: Bilingual | null
  is_visible: boolean
  media: Media
  created_at: string
  updated_at: string
}

export interface SectionRecord {
  id: number
  page_key: PageKey
  key: string
  eyebrow: Bilingual | null
  title: Bilingual | null
  body: Bilingual | null
  cta_label: Bilingual | null
  is_visible: boolean
  min_items: number
  max_items: number
  media: Media
  created_at: string
  updated_at: string
}

export interface SectionItem {
  id: number
  title: Bilingual | null
  text: Bilingual | null
  is_visible: boolean
  image: MediaImage | null
}

export interface HeroScene {
  id: number
  slug: string
  label: Bilingual
  message: Bilingual
  alt: Bilingual
  occasion_id: number | null
  card_x: number
  card_y: number
  card_rotate: number
  tint_color: string
  media: Media
  created_at: string
  updated_at: string
}

export interface CardNote {
  id: number
  occasion_id: number
  recipient: Bilingual
  body: Bilingual
  sender: Bilingual
  is_visible: boolean
  created_at: string
  updated_at: string
}

export interface DeliveryArea {
  id: number
  name: Bilingual
  fee_agorot: number
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface DeliveryAreaInput {
  name: Bilingual
  fee_agorot: number
  is_active: boolean
  updated_at?: string
}

export type OrderStatus =
  'new' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled'

export type NotificationStatus = 'pending' | 'sent' | 'failed'

/** One try at telling the owner about an order. */
export interface OrderNotification {
  status: NotificationStatus
  channel: string | null
  attempts: number
  /** Why it did not go, in Arabic. */
  error: string | null
  sent_at: string | null
  created_at: string
}

export interface OrderSummary {
  id: number
  number: string
  status: OrderStatus
  customer_name: string
  phone: string
  area_name: Bilingual
  total_agorot: number
  /** The latest try; null for an order made before notifications. */
  notification_status: NotificationStatus | null
  created_at: string
}

export interface OrderItem {
  name: Bilingual
  unit_price_agorot: number
  slots: number
  qty: number
  thumbnail: string | null
}

export interface OrderCard {
  style: Bilingual
  price_agorot: number
  thumbnail: string | null
  to: string
  from: string
  message: string
}

export interface OrderLine {
  type: 'product' | 'custom_box'
  name: Bilingual
  unit_price_agorot: number
  qty: number
  line_total_agorot: number
  thumbnail: string | null
  packaging_price_agorot: number | null
  contents: Bilingual[]
  items: OrderItem[]
  card: OrderCard | null
}

export interface OrderEntry {
  from: OrderStatus | null
  to: OrderStatus
  user: string | null
  note: string | null
  at: string
}

export interface Order extends OrderSummary {
  recipient_name: string
  recipient_phone: string
  preferred_delivery_date: string | null
  address: string
  notes: string | null
  lang: 'ar' | 'en'
  subtotal_agorot: number
  delivery_fee_agorot: number
  payment_method: 'cod'
  lines: OrderLine[]
  history: OrderEntry[]
  notifications: OrderNotification[]
}
