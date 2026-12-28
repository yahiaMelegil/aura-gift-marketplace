import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminApp from '../AdminApp'
import type { PageRecord, SectionItem, SectionRecord } from '../api/types'
import { saveSession } from '../auth/session'

const stamp = '2026-12-28T10:00:00+00:00'
const times = { created_at: stamp, updated_at: stamp }
const both = (ar: string) => ({ ar, en: `${ar} en` })

const page = (id: number, key: PageRecord['key'], title: string): PageRecord => ({
  ...times,
  id,
  key,
  title: both(title),
  lead: null,
  blocks: [],
  seo_title: null,
  seo_description: null,
  is_visible: true,
  media: { og: [] },
})

const section = (id: number, key: string, max: number, fixed = false): SectionRecord => ({
  ...times,
  id,
  page_key: 'home',
  key,
  eyebrow: null,
  title: null,
  body: null,
  cta_label: null,
  is_visible: true,
  min_items: fixed ? max : 1,
  max_items: max,
  media: {},
})

const item = (id: number, text: string): SectionItem => ({
  id,
  title: null,
  text: both(text),
  is_visible: true,
  image: null,
})

const json = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status })
const list = (data: unknown[]) =>
  json(200, { data, meta: { current_page: 1, per_page: 100, total: data.length, last_page: 1 } })

const home = page(1, 'home', 'أورا')
const about = page(4, 'about', 'قصتنا')
const marquee = section(2, 'marquee', 8)
const steps = section(3, 'steps', 3, true)
const lastShown = 'هذا آخر عنصر ظاهر في القسم. أظهر عنصراً آخر أولاً.'

let handlers: Record<string, () => Response>
let sent: [string, unknown][]
let role: 'admin' | 'staff'

beforeEach(() => {
  sent = []
  role = 'admin'
  handlers = {
    'GET /admin/auth/me': () => json(200, { data: { id: 1, name: 'ريم', role } }),
    'GET /admin/pages': () => list([home, about]),
    'GET /admin/pages/1': () => json(200, { data: home }),
    'GET /admin/pages/4': () => json(200, { data: about }),
    'GET /admin/sections': () => list([marquee, steps]),
    'GET /admin/sections/2': () => json(200, { data: marquee }),
    'GET /admin/sections/3': () => json(200, { data: steps }),
    'GET /admin/sections/2/items': () => json(200, { data: [item(1, 'تغليف'), item(2, 'بطاقات')] }),
    'GET /admin/sections/3/items': () =>
      json(200, { data: [item(5, 'أ'), item(6, 'ب'), item(7, 'ج')] }),
    'GET /admin/settings': () => json(200, { data: { free_delivery_threshold_agorot: 50000 } }),
  }
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init: RequestInit) => {
      const key = `${init.method ?? 'GET'} ${new URL(url).pathname.replace('/api/v1', '')}`
      if (init.method !== 'GET') {
        sent.push([key, init.body ? JSON.parse(init.body as string) : undefined])
      }
      if (!handlers[key]) throw new Error(`unexpected request: ${key}`)
      return Promise.resolve(handlers[key]())
    }),
  )
  saveSession('1|abc', new Date(Date.now() + 8 * 3_600_000).toISOString())
})
afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

function open(path: string) {
  const router = createMemoryRouter([{ path: '/admin/*', Component: AdminApp }], {
    initialEntries: [path],
  })
  render(<RouterProvider router={router} />)
  return router
}

const reasonWindow = () => screen.findByRole('dialog', { name: 'لم يُنفَّذ الطلب' })

describe('the content screens', () => {
  it.each(['/admin/pages', '/admin/sections/2', '/admin/hero-scenes', '/admin/card-notes/new'])(
    'are not for staff: %s',
    async (path) => {
      role = 'staff'
      open(path)
      expect(await screen.findByText('لا تملك صلاحية')).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'الصفحات والأقسام' })).not.toBeInTheDocument()
    },
  )

  it('offers hiding only for the pages that may be hidden', async () => {
    open('/admin/pages')
    expect(await screen.findByRole('switch', { name: 'إظهار عن أورا' })).toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: 'إظهار الرئيسية' })).not.toBeInTheDocument()
    expect(screen.getByText('صفحة أساسية لا تُخفى')).toBeInTheDocument()
  })

  it('edits a fixed section without adding, deleting, hiding or ordering', async () => {
    open('/admin/sections/3')
    await screen.findByRole('list', { name: 'الخطوات الثلاث' })

    expect(screen.getByText(/عدد هذه العناصر ثابت/)).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /^تعديل / })).toHaveLength(3)
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^حذف|^تحريك/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^إضافة/ })).not.toBeInTheDocument()
  })

  it("shows the server's reason in the shared window, and keeps the item", async () => {
    handlers['DELETE /admin/sections/2/items/1'] = () =>
      json(409, { message: lastShown, code: 'last_visible' })
    const user = userEvent.setup()
    open('/admin/sections/2')

    expect(await screen.findByText('2 من 8')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'حذف تغليف' }))
    await user.click(
      within(await screen.findByRole('dialog', { name: 'حذف تغليف؟' })).getByRole('button', {
        name: 'حذف',
      }),
    )
    const window = await reasonWindow()
    expect(within(window).getByText(lastShown)).toBeInTheDocument()
    await user.click(within(window).getByRole('button', { name: 'حسناً' }))
    expect(screen.getByText('تغليف')).toBeInTheDocument()
  })

  it('explains the one variable, previews it and reports a refused text', async () => {
    const refused = 'المتغير الوحيد المسموح هو {free_delivery}.'
    handlers['PUT /admin/sections/2/items/1'] = () =>
      json(422, {
        message: 'البيانات المرسلة غير صحيحة.',
        code: 'validation_failed',
        errors: { 'text.ar': [refused] },
      })
    const user = userEvent.setup()
    open('/admin/sections/2/items/1')
    const field = await screen.findByRole('textbox', { name: 'النص (بالعربية)' })
    expect(screen.getByText('{free_delivery}')).toBeInTheDocument()

    await user.clear(field)
    await user.type(field, 'شحن من {{free_delivery}')
    expect(await screen.findByText(/كما سيظهر بالعربية/)).toBeInTheDocument()
    expect(screen.getByText(/شحن من\D{0,4}500/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    const window = await reasonWindow()
    expect(within(window).getByText(refused)).toBeInTheDocument()
    expect(sent).toEqual([
      [
        'PUT /admin/sections/2/items/1',
        { text: { ar: 'شحن من {free_delivery}', en: 'تغليف en' }, is_visible: true },
      ],
    ])
  })

  it('stops adding at the maximum and says why', async () => {
    handlers['GET /admin/sections/2/items'] = () =>
      json(200, { data: Array.from({ length: 8 }, (_, i) => item(i + 1, `عبارة ${i + 1}`)) })
    open('/admin/sections/2')

    expect(await screen.findByRole('button', { name: 'إضافة عبارة' })).toBeDisabled()
    expect(screen.getByText(/وصلت إلى الحد الأقصى/)).toBeInTheDocument()
  })

  it('saves a section text and sends an emptied one as null', async () => {
    handlers['GET /admin/sections/3'] = () =>
      json(200, { data: { ...steps, eyebrow: both('كيف'), title: both('ثلاث') } })
    handlers['PUT /admin/sections/3'] = () => json(200, { data: { ...steps, title: both('جديد') } })
    const user = userEvent.setup()
    open('/admin/sections/3')

    await user.clear(await screen.findByRole('textbox', { name: 'سطر تمهيدي (بالعربية)' }))
    await user.clear(screen.getByRole('textbox', { name: 'سطر تمهيدي (بالإنجليزية)' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    expect(await screen.findByText('تم الحفظ.')).toBeInTheDocument()
    expect(sent[0]).toEqual([
      'PUT /admin/sections/3',
      { eyebrow: null, title: both('ثلاث'), is_visible: true, updated_at: stamp },
    ])
  })
})
