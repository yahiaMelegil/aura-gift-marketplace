import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdminUser } from './api/types'
import AdminApp from './AdminApp'
import { AuthContext, type AuthState } from './auth/context'
import { RequireRole } from './auth/guards'
import { readToken, saveSession } from './auth/session'
import { useCan } from './auth/useCan'
import { IDLE_LIMIT, WARN_BEFORE } from './auth/useIdleSignOut'

const admin: AdminUser = {
  id: 1,
  name: 'ريم',
  email: 'rim@example.test',
  role: 'admin',
  is_active: true,
}
const staff: AdminUser = { ...admin, id: 2, name: 'سامر', role: 'staff' }

const json = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })

type Handler = (init: RequestInit) => Response | Promise<Response>
let routes: Record<string, Handler>
const calls: string[] = []

beforeEach(() => {
  routes = {}
  calls.length = 0
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init: RequestInit) => {
      const key = `${init.method ?? 'GET'} ${new URL(url).pathname.replace('/api/v1', '')}`
      calls.push(key)
      const handler = routes[key]
      if (!handler) throw new Error(`unexpected request: ${key}`)
      return Promise.resolve(handler(init))
    }),
  )
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  sessionStorage.clear()
})

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>
}

function renderPanel(path = '/admin') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/*" element={<AdminApp />} />
      </Routes>
      <Where />
    </MemoryRouter>,
  )
}

const session = {
  token: '1|abc',
  expires_at: new Date(Date.now() + 8 * 3_600_000).toISOString(),
  user: admin,
}
const storeToken = () => saveSession('1|abc', session.expires_at)

describe('route guard', () => {
  it('sends a visitor without a session to the sign-in page', async () => {
    renderPanel('/admin')

    expect(await screen.findByRole('heading', { name: 'تسجيل الدخول' })).toBeInTheDocument()
    expect(screen.getByTestId('where')).toHaveTextContent('/admin/login')
    expect(calls).toEqual([])
  })

  it('opens the dashboard for a stored token the server still accepts', async () => {
    storeToken()
    routes['GET /admin/auth/me'] = () => json(200, { data: admin })

    renderPanel('/admin')

    expect(await screen.findByRole('heading', { level: 1, name: 'الرئيسية' })).toBeInTheDocument()
    expect(screen.getByText('أهلاً ريم')).toBeInTheDocument()
    expect(screen.getByText('لا توجد أقسام بعد')).toBeInTheDocument()
  })

  it('drops a stored token the server refuses and says the session ended', async () => {
    storeToken()
    routes['GET /admin/auth/me'] = () => json(401, { code: 'unauthenticated', message: 'x' })

    renderPanel('/admin')

    expect(await screen.findByText('انتهت جلستك. سجّل الدخول من جديد.')).toBeInTheDocument()
    expect(readToken()).toBeNull()
  })

  it('offers a retry when the server cannot be reached, and keeps the token', async () => {
    storeToken()
    let up = false
    routes['GET /admin/auth/me'] = () => {
      if (!up) throw new TypeError('Failed to fetch')
      return json(200, { data: admin })
    }
    const user = userEvent.setup()

    renderPanel('/admin')

    expect(await screen.findByText('تعذّر الاتصال بالخادم')).toBeInTheDocument()
    expect(readToken()).toBe('1|abc')

    up = true
    await user.click(screen.getByRole('button', { name: 'إعادة المحاولة' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'الرئيسية' })).toBeInTheDocument()
  })

  it('shows the unknown-page message inside the panel', async () => {
    storeToken()
    routes['GET /admin/auth/me'] = () => json(200, { data: admin })

    renderPanel('/admin/nothing-here')

    expect(await screen.findByRole('heading', { name: 'الصفحة غير موجودة' })).toBeInTheDocument()
  })

  it('goes back to the page that asked for the sign-in', async () => {
    routes['POST /admin/auth/login'] = () => json(200, { data: session })
    routes['GET /admin/auth/me'] = () => json(200, { data: admin })
    const user = userEvent.setup()

    renderPanel('/admin/somewhere')
    await user.type(await screen.findByLabelText('البريد الإلكتروني'), 'rim@example.test')
    await user.type(screen.getByLabelText('كلمة المرور'), 'a-long-enough-pass')
    await user.click(screen.getByRole('button', { name: 'دخول' }))

    await waitFor(() => expect(screen.getByTestId('where')).toHaveTextContent('/admin/somewhere'))
  })
})

describe('sign-in page', () => {
  async function fill(email: string, password: string) {
    const user = userEvent.setup()
    if (email) await user.type(await screen.findByLabelText('البريد الإلكتروني'), email)
    if (password) await user.type(screen.getByLabelText('كلمة المرور'), password)
    await user.click(screen.getByRole('button', { name: 'دخول' }))
    return user
  }

  it('signs in, stores only the token and shows the dashboard', async () => {
    routes['POST /admin/auth/login'] = (init) => {
      expect(JSON.parse(init.body as string)).toEqual({
        email: 'rim@example.test',
        password: 'a-long-enough-pass',
      })
      return json(200, { data: session })
    }
    renderPanel()

    await fill('rim@example.test', 'a-long-enough-pass')

    expect(await screen.findByText('أهلاً ريم')).toBeInTheDocument()
    expect(readToken()).toBe('1|abc')
    expect(sessionStorage.getItem('aura.admin.session')).not.toContain('rim@example.test')
  })

  it('checks the fields before asking the server', async () => {
    renderPanel()

    await fill('', '')
    expect(await screen.findByText('البريد الإلكتروني مطلوب.')).toBeInTheDocument()
    expect(screen.getByText('كلمة المرور مطلوبة.')).toBeInTheDocument()

    await fill('not-an-email', 'x')
    expect(await screen.findByText('يرجى إدخال بريد إلكتروني صحيح.')).toBeInTheDocument()
    expect(calls).toEqual([])
  })

  it('says the same thing for every wrong sign-in', async () => {
    routes['POST /admin/auth/login'] = () =>
      json(422, { code: 'invalid_credentials', message: 'x', errors: { email: ['x'] } })
    renderPanel()

    await fill('rim@example.test', 'wrong-wrong-wrong')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    )
    expect(readToken()).toBeNull()
  })

  it('says how long to wait after too many tries', async () => {
    routes['POST /admin/auth/login'] = () =>
      json(429, { code: 'too_many_requests', message: 'x' }, { 'Retry-After': '30' })
    renderPanel()

    await fill('rim@example.test', 'wrong-wrong-wrong')

    expect(await screen.findByRole('alert')).toHaveTextContent('بعد 30 ثانية')
  })

  it('says so when the server cannot be reached', async () => {
    routes['POST /admin/auth/login'] = () => {
      throw new TypeError('Failed to fetch')
    }
    renderPanel()

    await fill('rim@example.test', 'a-long-enough-pass')

    expect(await screen.findByRole('alert')).toHaveTextContent('تعذّر الاتصال بالخادم')
  })

  it('shows and hides the password', async () => {
    renderPanel()
    const user = userEvent.setup()
    const field = await screen.findByLabelText('كلمة المرور')
    expect(field).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'إظهار كلمة المرور' }))
    expect(field).toHaveAttribute('type', 'text')
    await user.click(screen.getByRole('button', { name: 'إخفاء كلمة المرور' }))
    expect(field).toHaveAttribute('type', 'password')
  })
})

describe('signing out', () => {
  it('revokes the token on the server and forgets it here', async () => {
    storeToken()
    routes['GET /admin/auth/me'] = () => json(200, { data: admin })
    routes['POST /admin/auth/logout'] = () => json(204)
    const user = userEvent.setup()
    renderPanel()

    await user.click(await screen.findByRole('button', { name: 'تسجيل الخروج' }))

    expect(await screen.findByText('تم تسجيل الخروج.')).toBeInTheDocument()
    expect(calls).toContain('POST /admin/auth/logout')
    expect(readToken()).toBeNull()
  })

  it('still signs out here when the server cannot be reached', async () => {
    storeToken()
    routes['GET /admin/auth/me'] = () => json(200, { data: admin })
    routes['POST /admin/auth/logout'] = () => {
      throw new TypeError('Failed to fetch')
    }
    const user = userEvent.setup()
    renderPanel()

    await user.click(await screen.findByRole('button', { name: 'تسجيل الخروج' }))

    expect(await screen.findByText('تم تسجيل الخروج.')).toBeInTheDocument()
    expect(readToken()).toBeNull()
  })
})

describe('page settings while the panel is open', () => {
  it('is Arabic, right to left, and not indexed, then put back', async () => {
    document.documentElement.lang = 'en'
    document.documentElement.dir = 'ltr'
    const view = renderPanel()
    await screen.findByRole('heading', { name: 'تسجيل الدخول' })

    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement).toHaveAttribute('lang', 'ar')
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    )
    expect(document.title).toBe('تسجيل الدخول | AURA | الإدارة')

    view.unmount()
    expect(document.querySelector('meta[name="robots"]')).toBeNull()
    expect(document.documentElement).toHaveAttribute('dir', 'ltr')
    expect(document.documentElement).toHaveAttribute('lang', 'en')
    expect(document.documentElement).not.toHaveAttribute('data-admin')
  })
})

describe('roles', () => {
  const state = (user: AdminUser | null) =>
    ({ status: user ? 'authenticated' : 'anonymous', user }) as unknown as AuthState

  function Probe() {
    return (
      <p>
        {String(useCan('admin'))} {String(useCan('staff'))} {String(useCan(['admin', 'staff']))}
      </p>
    )
  }

  it.each([
    [admin, 'true false true'],
    [staff, 'false true true'],
    [null, 'false false false'],
  ])('useCan for %o', (user, expected) => {
    render(
      <AuthContext.Provider value={state(user)}>
        <Probe />
      </AuthContext.Provider>,
    )
    expect(screen.getByText(expected)).toBeInTheDocument()
  })

  it('RequireRole shows the no-permission page to the wrong role', () => {
    render(
      <MemoryRouter>
        <AuthContext.Provider value={state(staff)}>
          <RequireRole role="admin">
            <p>secret</p>
          </RequireRole>
        </AuthContext.Provider>
      </MemoryRouter>,
    )

    expect(screen.queryByText('secret')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'لا تملك صلاحية' })).toBeInTheDocument()
  })

  it('RequireRole lets the right role through', () => {
    render(
      <MemoryRouter>
        <AuthContext.Provider value={state(admin)}>
          <RequireRole role="admin">
            <p>secret</p>
          </RequireRole>
        </AuthContext.Provider>
      </MemoryRouter>,
    )
    expect(screen.getByText('secret')).toBeInTheDocument()
  })
})

describe('idle sign-out', () => {
  async function signedIn() {
    // The fake clock must exist before the panel mounts, so its timers and Date.now() are the fake ones.
    vi.useFakeTimers({ shouldAdvanceTime: true })
    storeToken()
    routes['GET /admin/auth/me'] = () => json(200, { data: admin })
    routes['POST /admin/auth/logout'] = () => json(204)
    renderPanel()
    await screen.findByText('أهلاً ريم')
  }

  const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)))

  it('warns five minutes before the end and signs out after an hour of nothing', async () => {
    await signedIn()

    await wait(IDLE_LIMIT - WARN_BEFORE + 20_000)
    expect(screen.getByRole('dialog', { name: 'هل ما زلت هنا؟' })).toBeInTheDocument()

    await wait(WARN_BEFORE)
    expect(calls).toContain('POST /admin/auth/logout')
    expect(screen.getByText('تم تسجيل خروجك لعدم النشاط.')).toBeInTheDocument()
    expect(readToken()).toBeNull()
  })

  it('"stay" keeps the session and asks the server, so its own idle clock restarts', async () => {
    await signedIn()
    await wait(IDLE_LIMIT - WARN_BEFORE + 20_000)
    const before = calls.filter((c) => c === 'GET /admin/auth/me').length

    const button = screen.getByRole('button', { name: 'ابقَ متصلاً' })
    await act(async () => button.click())
    await wait(IDLE_LIMIT - WARN_BEFORE - 60_000)

    expect(calls.filter((c) => c === 'GET /admin/auth/me').length).toBeGreaterThan(before)
    expect(calls).not.toContain('POST /admin/auth/logout')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('pings the server while the person keeps working, and not otherwise', async () => {
    await signedIn()
    const pings = () => calls.filter((c) => c === 'GET /admin/auth/me').length
    const start = pings()

    await wait(11 * 60_000)
    expect(pings()).toBe(start)

    act(() => void window.dispatchEvent(new Event('pointerdown')))
    await wait(30_000)
    expect(pings()).toBe(start + 1)
  })
})
