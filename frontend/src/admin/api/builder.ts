import type { ListQuery } from './catalog'
import { request, requestPage, upload } from './client'
import type { BuilderOption, MediaImage } from './types'

export type BuilderEntity = 'packagings' | 'box-items' | 'card-styles'

export const listOptions = (kind: BuilderEntity, list: ListQuery, signal?: AbortSignal) =>
  requestPage<BuilderOption>(
    `/admin/${kind}?${new URLSearchParams({
      page: String(list.page),
      ...(list.search && { search: list.search }),
    })}`,
    signal,
  )
export const getOption = (kind: BuilderEntity, id: string, signal?: AbortSignal) =>
  request<BuilderOption>(`/admin/${kind}/${id}`, { signal })
export const createOption = (kind: BuilderEntity, body: object) =>
  request<BuilderOption>(`/admin/${kind}`, { method: 'POST', body })
export const saveOption = (kind: BuilderEntity, id: number, body: object) =>
  request<BuilderOption>(`/admin/${kind}/${id}`, { method: 'PUT', body })
export const uploadOptionPicture = (
  kind: BuilderEntity,
  id: number,
  collection: string,
  file: File,
  onProgress: (percent: number) => void,
) => upload<MediaImage>(`/admin/${kind}/${id}/media/${collection}`, file, onProgress)
