import { request, upload } from './client'
import type { AdminSettings, BrandCollection, MediaImage, SettingsValues } from './types'

export const getSettings = (signal?: AbortSignal) =>
  request<AdminSettings>('/admin/settings', { signal })

export const saveSettings = (values: SettingsValues) =>
  request<AdminSettings>('/admin/settings', { method: 'PUT', body: values })

export const uploadBrandImage = (
  collection: BrandCollection,
  file: File,
  onProgress: (percent: number) => void,
) => upload<MediaImage>(`/admin/settings/media/${collection}`, file, onProgress)

export const deleteMedia = (id: number) => request<void>(`/admin/media/${id}`, { method: 'DELETE' })
