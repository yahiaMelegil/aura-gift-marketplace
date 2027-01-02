import { request, requestPage } from './client'
import type { Order, OrderNotification, OrderStatus, OrderSummary } from './types'

export interface OrderQuery {
  page: number
  search: string
  status: string
  /** By each order's latest notification. */
  notification: string
  /** Days of the shop's calendar (Hebron), as YYYY-MM-DD. */
  from: string
  to: string
}

export function listOrders(
  { page, search, status, notification, from, to }: OrderQuery,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({
    page: String(page),
    ...(search && { search }),
    ...(status && { status }),
    ...(notification && { notification }),
    ...(from && { from }),
    ...(to && { to }),
  })
  return requestPage<OrderSummary>(`/admin/orders?${query}`, signal)
}

export const getOrder = (id: string, signal?: AbortSignal) =>
  request<Order>(`/admin/orders/${id}`, { signal })

/** `from` is the status on screen: the server refuses the change if someone moved the order since. */
export const moveOrder = (id: number, from: OrderStatus, status: OrderStatus, note: string) =>
  request<Order>(`/admin/orders/${id}/status`, {
    method: 'PATCH',
    body: { from, status, ...(note && { note }) },
  })

export const addOrderNote = (id: number, note: string) =>
  request<Order>(`/admin/orders/${id}/notes`, { method: 'POST', body: { note } })

export const resendNotification = (id: number) =>
  request<OrderNotification>(`/admin/orders/${id}/notifications/resend`, { method: 'POST' })
