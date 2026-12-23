import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminApp from '../AdminApp'
import type { AdminSettings, AdminUser } from '../api/types'
import { saveSession } from '../auth/session'

const admin: AdminUser = {
  id: 1,
  name: 'ريم',
  email: 'rim@example.test',
  role: 'admin',
  is_active: true,
}

const stored: AdminSettings = {
  platform_name: { ar: 'أورا', en: 'AURA GIFTS' },
  footer_lead: { ar: 'هدايا بعناية', en: 'Gifts with care' },
  phone: '',
  email: '',
  instagram: '',
  whatsapp: '',
  free_delivery_threshold_agorot: 50_000,
  default_delivery_fee_agorot: 2500,
  order_notification_phone: '',
  logo: null,
  mark_light: null,
  mark_dark: null,
}

const json = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status })

type Handler = (init: RequestInit) => Response
let handlers: Record<string, Handler>

beforeEach(() => {
  handlers = {
    'GET /admin/auth/me': () => json(200, { data: admin }),
    'GET /admin/settings': () => json(200, { data: stored }),
  }
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init: RequestInit) => {
      const key = `${init.method ?? 'GET'} ${new URL(url).pathname.replace('/api/v1', '')}`
      const handler = handlers[key]
      if (!handler) throw new Error(`unexpected request: ${key}`)
      return Promise.resolve(handler(init))
    }),
  )
  saveSession('1|abc', new Date(Date.now() + 8 * 3_600_000).toISOString())
})
afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

/** The form blocks navigation, which only a data router (as in main.tsx) supports. */
function open(path = '/admin/settings') {
  const router = createMemoryRouter([{ path: '/admin/*', Component: AdminApp }], {
    initialEntries: [path],
  })
  render(<RouterProvider router={router} />)
  return router
}

const fee = () => screen.findByRole('textbox', { name: 'رسوم التوصيل الافتراضية' })
const save = () => screen.getByRole('button', { name: 'حفظ' })

describe('settings screen', () => {
  it('shows the stored values, money in shekels', async () => {
    open()

    expect(await fee()).toHaveValue('25')
    expect(screen.getByRole('textbox', { name: 'اسم المنصة (بالإنجليزية)' })).toHaveValue(
      'AURA GIFTS',
    )
    expect(save()).toBeDisabled()
  })

  it('saves agorot and every field the server asks for', async () => {
    let sent: Record<string, unknown> = {}
    handlers['PUT /admin/settings'] = (init) => {
      sent = JSON.parse(init.body as string) as Record<string, unknown>
      return json(200, { data: { ...stored, ...sent } })
    }
    const user = userEvent.setup()
    open()

    await user.clear(await fee())
    await user.type(await fee(), '30.5')
    await user.click(save())

    expect(await screen.findByText('تم الحفظ.')).toBeInTheDocument()
    expect(sent.default_delivery_fee_agorot).toBe(3050)
    expect(Object.keys(sent).sort()).toEqual(
      Object.keys(stored)
        .filter((key) => !['logo', 'mark_light', 'mark_dark'].includes(key))
        .sort(),
    )
    expect(save()).toBeDisabled()
  })

  it('marks a missing language and does not send it', async () => {
    const user = userEvent.setup()
    open()

    const name = await screen.findByRole('textbox', { name: 'اسم المنصة (بالإنجليزية)' })
    await user.clear(name)
    expect(screen.getByText('ناقص')).toBeInTheDocument()
    await user.click(save())

    expect(await screen.findByText('هذا الحقل مطلوب.')).toBeInTheDocument()
    expect(name).toHaveAttribute('aria-invalid', 'true')
  })

  it('puts the server errors on their fields and keeps what was typed', async () => {
    handlers['PUT /admin/settings'] = () =>
      json(422, {
        message: 'x',
        code: 'validation_failed',
        errors: { 'platform_name.ar': ['الاسم مرفوض.'] },
      })
    const user = userEvent.setup()
    open()

    const name = await screen.findByRole('textbox', { name: 'اسم المنصة (بالعربية)' })
    await user.type(name, ' جديد')
    await user.click(save())

    expect(await screen.findByText('الاسم مرفوض.')).toBeInTheDocument()
    expect(screen.getByText('راجع الحقول المعلّمة.')).toBeInTheDocument()
    expect(name).toHaveValue('أورا جديد')
  })

  it('asks before leaving with unsaved changes', async () => {
    const user = userEvent.setup()
    const router = open()

    await user.type(await fee(), '0')
    await user.click(screen.getByRole('link', { name: 'الرئيسية' }))

    const dialog = await screen.findByRole('dialog', { name: 'تغييرات لم تُحفظ' })
    expect(router.state.location.pathname).toBe('/admin/settings')
    await user.click(within(dialog).getByRole('button', { name: 'غادر بدون حفظ' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin'))
  })

  it('does not show the page or its link to staff', async () => {
    handlers['GET /admin/auth/me'] = () => json(200, { data: { ...admin, role: 'staff' } })
    open()

    expect(await screen.findByRole('heading', { name: 'لا تملك صلاحية' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'الإعدادات' })).not.toBeInTheDocument()
  })
})

describe('brand pictures', () => {
  const logo = { id: 7, url: 'http://localhost:8000/media/7/w480.webp', width: 480, height: 96 }
  const png = () => new File(['x'], 'logo.png', { type: 'image/png' })

  class FakeXhr {
    static reply = { status: 201, body: {} as unknown }
    static sent: string[] = []
    upload: { onprogress?: (event: ProgressEvent) => void } = {}
    status = 0
    responseText = ''
    onload?: () => void
    url = ''
    open(_: string, url: string) {
      this.url = url
    }
    setRequestHeader() {}
    getResponseHeader() {
      return null
    }
    send() {
      FakeXhr.sent.push(this.url)
      this.status = FakeXhr.reply.status
      this.responseText = JSON.stringify(FakeXhr.reply.body)
      setTimeout(() => this.onload?.())
    }
  }

  beforeEach(() => {
    FakeXhr.sent = []
    vi.stubGlobal('XMLHttpRequest', FakeXhr)
    URL.createObjectURL = () => 'blob:preview'
    URL.revokeObjectURL = () => {}
  })

  it('uploads at once and shows the stored picture', async () => {
    FakeXhr.reply = { status: 201, body: { data: logo } }
    const user = userEvent.setup()
    open()

    await user.upload(await screen.findByLabelText('ملف الشعار'), png())

    expect(await screen.findByText('تم رفع الشعار.')).toBeInTheDocument()
    expect(FakeXhr.sent).toEqual(['http://localhost:8000/api/v1/admin/settings/media/logo'])
    expect(screen.getByRole('img', { name: 'الشعار الحالي' })).toHaveAttribute('src', logo.url)
  })

  it('shows why the server refused a picture', async () => {
    FakeXhr.reply = {
      status: 422,
      body: { message: 'x', errors: { file: ['الصورة أصغر من المطلوب.'] } },
    }
    const user = userEvent.setup()
    open()

    await user.upload(await screen.findByLabelText('ملف الشعار'), png())

    expect(await screen.findByRole('alert')).toHaveTextContent('الصورة أصغر من المطلوب.')
  })

  it('removes a picture only after the question', async () => {
    handlers['GET /admin/settings'] = () => json(200, { data: { ...stored, logo } })
    handlers['DELETE /admin/media/7'] = () => json(204, null)
    const user = userEvent.setup()
    open()

    await user.click(await screen.findByRole('button', { name: 'حذف الشعار' }))
    const dialog = await screen.findByRole('dialog', { name: 'حذف الشعار؟' })
    await user.click(within(dialog).getByRole('button', { name: 'حذف' }))

    expect(await screen.findByText('تم حذف الشعار.')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'الشعار الحالي' })).toHaveAttribute(
      'src',
      '/brand/aura-logo-480.webp',
    )
  })
})
