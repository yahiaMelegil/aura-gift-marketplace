import type { BuilderEntity } from './builder'
import { request, requestPage, upload } from './client'
import type { MediaImage, Occasion, OccasionInput, Product, ProductInput } from './types'

export type Entity = 'occasions' | 'products' | 'delivery-areas' | BuilderEntity

export interface ListQuery {
  page: number
  search: string
}

const query = ({ page, search }: ListQuery) =>
  `?${new URLSearchParams({ page: String(page), ...(search && { search }) })}`

/** Every record, page after page: ordering and choosing need the whole list. */
export async function allRecords<T>(entity: Entity, signal?: AbortSignal): Promise<T[]> {
  const rows: T[] = []
  let page = 1
  let last: number
  do {
    const { data, meta } = await requestPage<T>(
      `/admin/${entity}?per_page=100&page=${page}`,
      signal,
    )
    rows.push(...data)
    last = meta.last_page
    page += 1
  } while (page <= last)
  return rows
}

export const listOccasions = (list: ListQuery, signal?: AbortSignal) =>
  requestPage<Occasion>(`/admin/occasions${query(list)}`, signal)
export const allOccasions = (signal?: AbortSignal) => allRecords<Occasion>('occasions', signal)
export const getOccasion = (id: string, signal?: AbortSignal) =>
  request<Occasion>(`/admin/occasions/${id}`, { signal })
export const createOccasion = (body: OccasionInput) =>
  request<Occasion>('/admin/occasions', { method: 'POST', body })
export const saveOccasion = (id: number, body: OccasionInput) =>
  request<Occasion>(`/admin/occasions/${id}`, { method: 'PUT', body })

export const listProducts = (list: ListQuery, signal?: AbortSignal) =>
  requestPage<Product>(`/admin/products${query(list)}`, signal)
export const allProducts = (signal?: AbortSignal) => allRecords<Product>('products', signal)
export const getProduct = (id: string, signal?: AbortSignal) =>
  request<Product>(`/admin/products/${id}`, { signal })
export const createProduct = (body: ProductInput) =>
  request<Product>('/admin/products', { method: 'POST', body })
export const saveProduct = (id: number, body: ProductInput) =>
  request<Product>(`/admin/products/${id}`, { method: 'PUT', body })

export const setVisibility = (entity: Entity, id: number, is_visible: boolean) =>
  request<unknown>(`/admin/${entity}/${id}/visibility`, {
    method: 'PATCH',
    body: { is_visible },
  })
export const setAvailability = (id: number, is_available: boolean) =>
  request<Product>(`/admin/products/${id}/availability`, {
    method: 'PATCH',
    body: { is_available },
  })
export const removeRecord = (entity: Entity, id: number) =>
  request<void>(`/admin/${entity}/${id}`, { method: 'DELETE' })
export const reorderRecords = (entity: Entity, ids: number[]) =>
  request<void>(`/admin/${entity}/reorder`, { method: 'PUT', body: { ids } })

/** Exactly three, in the order of the home page. */
export const saveFeatured = (ids: number[]) =>
  request<void>('/admin/products/featured', { method: 'PUT', body: { ids } })

export const uploadPicture = (product: number, file: File, onProgress: (percent: number) => void) =>
  upload<MediaImage>(`/admin/products/${product}/media/gallery`, file, onProgress)
export const reorderPictures = (product: number, ids: number[]) =>
  request<void>(`/admin/products/${product}/media/reorder`, { method: 'PUT', body: { ids } })
