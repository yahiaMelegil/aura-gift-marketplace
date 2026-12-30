import {
  Candy,
  FileText,
  Images,
  MessageSquareHeart,
  Gift,
  LayoutDashboard,
  ListOrdered,
  Mail,
  Package,
  PartyPopper,
  Settings,
  ShoppingBag,
  Truck,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '../api/types'
import { t } from '../i18n'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Who sees the link. The page itself is guarded as well. */
  roles: Role[]
  end?: boolean
}

/** Each later stage adds its entries here, with the roles that may open them. */
export const NAV: NavItem[] = [
  {
    to: '/admin',
    label: t.nav.dashboard,
    icon: LayoutDashboard,
    roles: ['admin', 'staff'],
    end: true,
  },
  { to: '/admin/orders', label: t.nav.orders, icon: ShoppingBag, roles: ['admin', 'staff'] },
  { to: '/admin/products', label: t.nav.products, icon: Gift, roles: ['admin', 'staff'] },
  { to: '/admin/occasions', label: t.nav.occasions, icon: PartyPopper, roles: ['admin'] },
  { to: '/admin/packagings', label: t.nav.packagings, icon: Package, roles: ['admin'] },
  { to: '/admin/box-items', label: t.nav.boxItems, icon: Candy, roles: ['admin'] },
  { to: '/admin/card-styles', label: t.nav.cardStyles, icon: Mail, roles: ['admin'] },
  { to: '/admin/pages', label: t.nav.pages, icon: FileText, roles: ['admin'] },
  { to: '/admin/hero-scenes', label: t.nav.heroScenes, icon: Images, roles: ['admin'] },
  { to: '/admin/card-notes', label: t.nav.cardNotes, icon: MessageSquareHeart, roles: ['admin'] },
  { to: '/admin/delivery-areas', label: t.nav.deliveryAreas, icon: Truck, roles: ['admin'] },
  { to: '/admin/menus', label: t.nav.menus, icon: ListOrdered, roles: ['admin'] },
  { to: '/admin/settings', label: t.nav.settings, icon: Settings, roles: ['admin'] },
]
