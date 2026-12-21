import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearSession, readToken, saveSession } from '../auth/session'
import { ApiError, onUnauthorized, request } from './client'

const reply = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })

let fetchMock: ReturnType<typeof vi.fn>

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  vi.unstubAllGlobals()
  clearSession()
})

describe('request', () => {
  it('sends the Bearer token from sessionStorage, JSON, and no cookies', async () => {
    saveSession('7|secret', new Date(Date.now() + 60_000).toISOString())
    fetchMock.mockResolvedValue(reply(200, { data: { id: 1 } }))

    await expect(request('/admin/auth/me')).resolves.toEqual({ id: 1 })

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('http://localhost:8000/api/v1/admin/auth/me')
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer 7|secret',
      Accept: 'application/json',
    })
    expect(init.credentials).toBe('omit')
  })

  it('sends no Authorization header when there is no token, or for the sign-in call', async () => {
    fetchMock.mockResolvedValue(reply(200, { data: {} }))
    await request('/admin/auth/login', { method: 'POST', body: { a: 1 }, auth: false })

    const init = fetchMock.mock.calls[0][1] as RequestInit
    expect(init.headers).not.toHaveProperty('Authorization')
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' })
    expect(init.body).toBe('{"a":1}')
  })

  it('returns nothing for 204', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))
    await expect(request('/admin/auth/logout', { method: 'POST' })).resolves.toBeUndefined()
  })

  it('on 401 forgets the token and tells the listeners once', async () => {
    saveSession('7|secret', new Date(Date.now() + 60_000).toISOString())
    fetchMock.mockResolvedValue(reply(401, { code: 'unauthenticated', message: 'x' }))
    const listener = vi.fn()
    const off = onUnauthorized(listener)

    await expect(request('/admin/auth/me')).rejects.toMatchObject({
      status: 401,
      code: 'unauthenticated',
    })

    expect(readToken()).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
    off()
  })

  it('on 403 keeps the session and throws the server code', async () => {
    saveSession('7|secret', new Date(Date.now() + 60_000).toISOString())
    fetchMock.mockResolvedValue(reply(403, { code: 'forbidden', message: 'no' }))
    const listener = vi.fn()
    const off = onUnauthorized(listener)

    await expect(request('/admin/users')).rejects.toMatchObject({ status: 403, code: 'forbidden' })

    expect(readToken()).toBe('7|secret')
    expect(listener).not.toHaveBeenCalled()
    off()
  })

  it('on 409 throws a conflict', async () => {
    fetchMock.mockResolvedValue(reply(409, { code: 'conflict', message: 'state' }))
    await expect(
      request('/admin/orders/1/status', { method: 'PUT', body: {} }),
    ).rejects.toMatchObject({
      status: 409,
      code: 'conflict',
    })
  })

  it('on 422 carries the field errors', async () => {
    fetchMock.mockResolvedValue(
      reply(422, { code: 'validation_failed', message: 'bad', errors: { email: ['required'] } }),
    )

    const error = await request('/x', { method: 'POST', body: {}, auth: false }).catch(
      (e: unknown) => e,
    )

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).errors).toEqual({ email: ['required'] })
  })

  it('on 429 carries Retry-After', async () => {
    fetchMock.mockResolvedValue(
      reply(429, { code: 'too_many_requests', message: 'slow' }, { 'Retry-After': '42' }),
    )
    await expect(request('/x', { auth: false })).rejects.toMatchObject({
      status: 429,
      retryAfter: 42,
    })
  })

  it('turns a lost connection into a network error', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    const error = (await request('/x', { auth: false }).catch((e: unknown) => e)) as ApiError
    expect(error.isNetwork).toBe(true)
  })

  it('survives an answer that is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html>oops</html>', { status: 502 }))
    await expect(request('/x', { auth: false })).rejects.toMatchObject({
      status: 502,
      code: 'error',
    })
  })
})

describe('session storage', () => {
  it('drops a token past its end', () => {
    saveSession('1|old', new Date(Date.now() - 1000).toISOString())
    expect(readToken()).toBeNull()
  })

  it('keeps only the token and its end', () => {
    saveSession('1|abc', new Date(Date.now() + 60_000).toISOString())
    const stored = JSON.parse(sessionStorage.getItem('aura.admin.session') ?? '{}') as object
    expect(Object.keys(stored).sort()).toEqual(['expiresAt', 'token'])
  })
})
