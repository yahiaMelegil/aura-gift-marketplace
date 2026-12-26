import { request } from './client'
import type { MenuLink } from './types'

/** Both menus hold a handful of links, so one page of the largest size is all of them. */
export const getMenuLinks = (signal?: AbortSignal) =>
  request<MenuLink[]>('/admin/menu-links?per_page=100', { signal })

export const saveMenuLink = (link: MenuLink) =>
  request<MenuLink>(`/admin/menu-links/${link.id}`, {
    method: 'PUT',
    body: {
      location: link.location,
      route_key: link.route_key,
      label: link.label,
      is_visible: link.is_visible,
      updated_at: link.updated_at,
    },
  })

export const setMenuLinkVisibility = (id: number, is_visible: boolean) =>
  request<MenuLink>(`/admin/menu-links/${id}/visibility`, {
    method: 'PATCH',
    body: { is_visible },
  })

/** Every link of both menus, in the wanted order. */
export const reorderMenuLinks = (ids: number[]) =>
  request<void>('/admin/menu-links/reorder', { method: 'PUT', body: { ids } })
