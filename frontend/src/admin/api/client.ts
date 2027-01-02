import { t } from '../i18n'
import { clearSession, readToken } from '../auth/session'

/** The body every API error has (docs/openapi.yaml, schema Error). */
interface ErrorBody {
  message?: string
  code?: string
  errors?: Record<string, string[]>
}

/** What a failed call throws. The screens decide what to show; none of them parses a response. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly errors: Record<string, string[]>
  readonly retryAfter: number | null

  constructor(
    status: number,
    code: string,
    message: string,
    errors: Record<string, string[]> = {},
    retryAfter: number | null = null,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.errors = errors
    this.retryAfter = retryAfter
  }

  get isNetwork() {
    return this.status === 0
  }
}

/** A 409 with one of these is a rule of the content, with the server's own reason; any other is a stale form. */
export const RULE_CODES = [
  'last_visible',
  'fixed_items',
  'item_limit',
  'stale_status',
  'transition_not_allowed',
]

/** The backend address is an environment setting (VITE_API_URL), never written in the code. */
export function apiBase(): string {
  const url = import.meta.env.VITE_API_URL as string | undefined
  if (url) return url.replace(/\/+$/, '')
  if (import.meta.env.PROD) throw new ApiError(0, 'config', 'VITE_API_URL is not set')
  return 'http://localhost:8000/api/v1'
}

type Listener = () => void
const unauthorized = new Set<Listener>()

/** Called once for every 401 on a signed-in call, after the stored session is gone. */
export function onUnauthorized(listener: Listener): () => void {
  unauthorized.add(listener)
  return () => unauthorized.delete(listener)
}

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  /** False for the sign-in call, which has no token yet. */
  auth?: boolean
}

/** Where a page sits in its list. */
export interface PageMeta {
  current_page: number
  per_page: number
  total: number
  last_page: number
}

/**
 * The one way the panel talks to the API: Bearer token from sessionStorage, JSON both ways.
 * 401 ends the session; 403, 409, 422 and 429 reach the caller as an ApiError with the server's code and field errors.
 */
export async function request<T>(path: string, options: Options = {}): Promise<T> {
  return (await send<{ data: T } | undefined>(path, options))?.data as T
}

/** A list together with its page numbers. */
export const requestPage = <T>(path: string, signal?: AbortSignal) =>
  send<{ data: T[]; meta: PageMeta }>(path, { signal })

/** The whole answer body; undefined when there is none (204). */
async function send<T>(path: string, options: Options): Promise<T> {
  const { method = 'GET', body, signal, auth = true } = options
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const token = auth ? readToken() : null
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`${apiBase()}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      // No cookies, ever: the token is the only credential.
      credentials: 'omit',
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'network', t.errors.network)
  }

  if (response.status === 204) return undefined as T

  const data: unknown = await response.json().catch(() => null)
  if (response.ok) return data as T

  throw failure(response.status, data, response.headers.get('Retry-After'), auth && !!token)
}

/** The error of a refused call; a 401 on a signed-in call also ends the session. */
function failure(status: number, data: unknown, retryAfter: string | null, signedIn: boolean) {
  const error = (data ?? {}) as ErrorBody
  const retry = Number(retryAfter)

  if (status === 401 && signedIn) {
    clearSession()
    unauthorized.forEach((listener) => listener())
  }

  return new ApiError(
    status,
    error.code ?? 'error',
    error.message ?? t.errors.server,
    error.errors,
    Number.isFinite(retry) && retry > 0 ? retry : null,
  )
}

/** Sends one file as `file`. XMLHttpRequest because fetch cannot report how much was sent. */
export function upload<T>(
  path: string,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const token = readToken()
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${apiBase()}${path}`)
    xhr.setRequestHeader('Accept', 'application/json')
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
    }
    xhr.onerror = () => reject(new ApiError(0, 'network', t.errors.network))
    xhr.onload = () => {
      let data: unknown = null
      try {
        data = JSON.parse(xhr.responseText)
      } catch {
        /* Not JSON: the status decides. */
      }
      if (xhr.status >= 200 && xhr.status < 300) return resolve((data as { data: T }).data)
      // Asked only on 429: the browser logs a warning for a header the API does not expose.
      const retry = xhr.status === 429 ? xhr.getResponseHeader('Retry-After') : null
      reject(failure(xhr.status, data, retry, !!token))
    }

    const body = new FormData()
    body.append('file', file)
    xhr.send(body)
  })
}
