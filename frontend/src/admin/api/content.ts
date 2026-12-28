import { request, requestPage, upload } from './client'
import type {
  CardNote,
  HeroScene,
  MediaImage,
  PageRecord,
  SectionItem,
  SectionRecord,
} from './types'

/** Pages, their sections and items, the hero scenes and the card notes (stage 7b). */

type Progress = (percent: number) => void

/** Every record, page after page. */
async function all<T>(path: string, signal?: AbortSignal): Promise<T[]> {
  const rows: T[] = []
  let page = 1
  let last: number
  do {
    const { data, meta } = await requestPage<T>(`${path}?per_page=100&page=${page}`, signal)
    rows.push(...data)
    last = meta.last_page
    page += 1
  } while (page <= last)
  return rows
}

const put = <T>(path: string, body: object) => request<T>(path, { method: 'PUT', body })
const post = <T>(path: string, body: object) => request<T>(path, { method: 'POST', body })
const remove = (path: string) => request<void>(path, { method: 'DELETE' })
const show = (path: string, is_visible: boolean) =>
  request<unknown>(`${path}/visibility`, { method: 'PATCH', body: { is_visible } })
const order = (path: string, ids: number[]) => put<void>(`${path}/reorder`, { ids })

export const listPages = (signal?: AbortSignal) => all<PageRecord>('/admin/pages', signal)
export const getPage = (id: string, signal?: AbortSignal) =>
  request<PageRecord>(`/admin/pages/${id}`, { signal })
export const savePage = (id: number, body: object) => put<PageRecord>(`/admin/pages/${id}`, body)
export const uploadPageImage = (id: number, collection: string, file: File, progress: Progress) =>
  upload<MediaImage>(`/admin/pages/${id}/media/${collection}`, file, progress)

export const listSections = (signal?: AbortSignal) => all<SectionRecord>('/admin/sections', signal)
export const getSection = (id: string, signal?: AbortSignal) =>
  request<SectionRecord>(`/admin/sections/${id}`, { signal })
export const saveSection = (id: number, body: object) =>
  put<SectionRecord>(`/admin/sections/${id}`, body)
export const showSection = (id: number, visible: boolean) => show(`/admin/sections/${id}`, visible)
export const orderSections = (ids: number[]) => order('/admin/sections', ids)
export const uploadSectionImage = (
  id: number,
  collection: string,
  file: File,
  progress: Progress,
) => upload<MediaImage>(`/admin/sections/${id}/media/${collection}`, file, progress)

const items = (section: number | string) => `/admin/sections/${section}/items`
export const listItems = (section: string | number, signal?: AbortSignal) =>
  request<SectionItem[]>(items(section), { signal })
export const createItem = (section: number, body: object) => post<SectionItem>(items(section), body)
export const saveItem = (section: number, id: number, body: object) =>
  put<SectionItem>(`${items(section)}/${id}`, body)
export const deleteItem = (section: number, id: number) => remove(`${items(section)}/${id}`)
export const orderItems = (section: number, ids: number[]) => order(items(section), ids)
export const uploadItemImage = (section: number, id: number, file: File, progress: Progress) =>
  upload<MediaImage>(`${items(section)}/${id}/media/image`, file, progress)

export const listScenes = (signal?: AbortSignal) => all<HeroScene>('/admin/hero-scenes', signal)
export const getScene = (id: string, signal?: AbortSignal) =>
  request<HeroScene>(`/admin/hero-scenes/${id}`, { signal })
export const saveScene = (id: number, body: object) =>
  put<HeroScene>(`/admin/hero-scenes/${id}`, body)
export const orderScenes = (ids: number[]) => order('/admin/hero-scenes', ids)
export const uploadSceneImage = (id: number, collection: string, file: File, progress: Progress) =>
  upload<MediaImage>(`/admin/hero-scenes/${id}/media/${collection}`, file, progress)

export const listNotes = (
  { page, search, occasion }: { page: number; search: string; occasion: string },
  signal?: AbortSignal,
) =>
  requestPage<CardNote>(
    `/admin/card-notes?${new URLSearchParams({
      page: String(page),
      ...(search && { search }),
      ...(occasion && { occasion_id: occasion }),
    })}`,
    signal,
  )
export const allNotes = (signal?: AbortSignal) => all<CardNote>('/admin/card-notes', signal)
export const getNote = (id: string, signal?: AbortSignal) =>
  request<CardNote>(`/admin/card-notes/${id}`, { signal })
export const createNote = (body: object) => post<CardNote>('/admin/card-notes', body)
export const saveNote = (id: number, body: object) => put<CardNote>(`/admin/card-notes/${id}`, body)
export const deleteNote = (id: number) => remove(`/admin/card-notes/${id}`)
export const showNote = (id: number, visible: boolean) => show(`/admin/card-notes/${id}`, visible)
export const orderNotes = (ids: number[]) => order('/admin/card-notes', ids)
