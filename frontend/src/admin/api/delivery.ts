import { request, requestPage } from './client'
import type { ListQuery } from './catalog'
import type { DeliveryArea, DeliveryAreaInput } from './types'

export const listAreas = ({ page, search }: ListQuery, signal?: AbortSignal) =>
  requestPage<DeliveryArea>(
    `/admin/delivery-areas?${new URLSearchParams({ page: String(page), ...(search && { search }) })}`,
    signal,
  )
export const getArea = (id: string, signal?: AbortSignal) =>
  request<DeliveryArea>(`/admin/delivery-areas/${id}`, { signal })
export const createArea = (body: DeliveryAreaInput) =>
  request<DeliveryArea>('/admin/delivery-areas', { method: 'POST', body })
export const saveArea = (id: number, body: DeliveryAreaInput) =>
  request<DeliveryArea>(`/admin/delivery-areas/${id}`, { method: 'PUT', body })
