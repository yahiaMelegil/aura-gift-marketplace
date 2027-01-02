import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatDateTime } from '../../lib/format'
import AdminApp from '../AdminApp'
import type { Order, Role } from '../api/types'
import { saveSession } from '../auth/session'
import { movesOf } from '../resources/order'

const stamp = '2026-12-30T22:30:00+00:00'
const order: Order = {
  id: 7,
  number: 'AURA-2026-000007',
  status: 'confirmed',
  customer_name: '<img src=x onerror=alert(1)>',
  phone: '0599123456',
  area_name: { ar: 'نابلس', en: 'Nablus' },
  total_agorot: 31200,
  notification_status: 'failed',
  created_at: stamp,
  recipient_name: 'نور',
  recipient_phone: '0599000000',
  preferred_delivery_date: null,
  address: 'شارع فيصل\nالطابق 2',
  notes: '<b>bold</b>',
  lang: 'ar',
  subtotal_agorot: 28700,
  delivery_fee_agorot: 2500,
  payment_method: 'cod',
  lines: [
    {
      type: 'custom_box',
      name: { ar: 'العلبة الصغيرة', en: 'The Petite' },
      unit_price_agorot: 28700,
      qty: 1,
      line_total_agorot: 28700,
      thumbnail: null,
      packaging_price_agorot: 4000,
      contents: [],
      items: [
        {
          name: { ar: 'تمر', en: 'Dates' },
          unit_price_agorot: 5800,
          slots: 1,
          qty: 4,
          thumbnail: 'http://localhost:8000/media/orders/a.webp',
        },
      ],
      card: {
        style: { ar: 'برقوقي', en: 'Plum' },
        price_agorot: 1500,
        thumbnail: null,
        to: 'نور',
        from: '',
        message: '<script>x</script>',
      },
    },
  ],
  notifications: [
    {
      status: 'failed',
      channel: 'telegram',
      attempts: 5,
      error: 'تعذّر الاتصال بخدمة الإرسال.',
      sent_at: null,
      created_at: stamp,
    },
  ],
  history: [
    { from: null, to: 'new', user: null, note: null, at: stamp },
    { from: 'new', to: 'confirmed', user: 'ريم', note: 'اتصلت بالزبون', at: stamp },
  ],
}
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })
const list = (data: unknown[]) =>
  json(200, { data, meta: { current_page: 1, per_page: 25, total: data.length, last_page: 1 } })

let handlers: Record<string, () => Response>
let sent: [string, unknown][]
let asked: string[]
let role: Role
let current: Order

beforeEach(() => {
  sent = []
  asked = []
  role = 'admin'
  current = order
  handlers = {
    'GET /admin/auth/me': () => json(200, { data: { id: 1, name: 'ريم', role } }),
    'GET /admin/orders': () => list([order]),
    'GET /admin/orders/7': () => json(200, { data: current }),
    'GET /site': () =>
      json(200, { data: { platform_name: { ar: 'أورا', en: 'AURA' }, logo: null } }),
  }
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init: RequestInit) => {
      const address = new URL(url)
      const key = `${init.method ?? 'GET'} ${address.pathname.replace('/api/v1', '')}`
      asked.push(address.search)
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
  const router = createMemoryRouter([{ path: '/admin/*', element: <AdminApp /> }], {
    initialEntries: [path],
  })
  render(<RouterProvider router={router} />)
  return userEvent.setup()
}

describe('dates', () => {
  it('are those of Hebron, wherever the reader is', () => {
    // 22:30 UTC on the 30th is already the 31st in Hebron.
    expect(formatDateTime(stamp, 'ar')).toContain('31')
  })
})

describe('the orders list', () => {
  it('sends the filters kept in the address, with Arabic digits turned', async () => {
    open('/admin/orders?status=new&from=2026-12-01&to=2026-12-31&search=٠٥٩٩')

    await screen.findByRole('link', { name: order.number })
    const query = new URLSearchParams(asked.find((search) => search.includes('status'))!)
    expect(Object.fromEntries(query)).toEqual({
      page: '1',
      status: 'new',
      from: '2026-12-01',
      to: '2026-12-31',
      search: '0599',
    })
  })

  it('says there is nothing yet, or nothing found', async () => {
    handlers['GET /admin/orders'] = () => list([])
    const user = open('/admin/orders')

    expect(await screen.findByText('لا توجد طلبات بعد.')).toBeVisible()
    await user.selectOptions(screen.getByRole('combobox', { name: 'الحالة' }), 'cancelled')
    expect(await screen.findByText('لا توجد نتائج.')).toBeVisible()
    await user.click(screen.getByRole('button', { name: 'مسح الفلاتر' }))
    expect(await screen.findByText('لا توجد طلبات بعد.')).toBeVisible()
  })

  it('offers to try again when it cannot load', async () => {
    handlers['GET /admin/orders'] = () => json(500, {})
    open('/admin/orders')

    expect(
      await screen.findByRole('button', { name: 'إعادة المحاولة' }, { timeout: 4000 }),
    ).toBeVisible()
  })
})

describe('the owner notification', () => {
  const failed = order.notifications[0]
  const waiting = (created_at: string) => ({
    ...order,
    notification_status: 'pending' as const,
    notifications: [failed, { ...failed, status: 'pending' as const, error: null, created_at }],
  })

  it('is shown in the list and filtered by', async () => {
    const user = open('/admin/orders')
    await screen.findByRole('link', { name: order.number })
    expect(within(screen.getByRole('table')).getByText('فشل')).toBeVisible()

    await user.selectOptions(screen.getByRole('combobox', { name: 'إشعار الطلب' }), 'failed')
    await waitFor(() => expect(asked.some((s) => s.includes('notification=failed'))).toBe(true))
  })

  it('lists the tries with their reason', async () => {
    open('/admin/orders/7')

    expect(await screen.findByText('تعذّر الاتصال بخدمة الإرسال.')).toBeVisible()
    expect(screen.getByText('Telegram')).toBeVisible()
    expect(screen.getByText(/المحاولات: 5/)).toBeVisible()
  })

  it('says that the log reaches nobody', async () => {
    current = { ...order, notifications: [{ ...failed, status: 'sent', channel: 'log' }] }
    open('/admin/orders/7')

    expect(await screen.findByText('سجل السيرفر (لم يصل لأحد)')).toBeVisible()
  })

  it('is sent again after a confirmation, by staff too', async () => {
    role = 'staff'
    handlers['POST /admin/orders/7/notifications/resend'] = () => {
      current = waiting(new Date().toISOString())
      return json(202, { data: current.notifications[1] })
    }
    const user = open('/admin/orders/7')

    await user.click(await screen.findByRole('button', { name: 'إعادة الإرسال' }))
    expect(sent).toEqual([])
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'إرسال' }))

    expect(await screen.findByText('أُضيف الإشعار إلى الإرسال.')).toBeVisible()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'إعادة الإرسال' })).toBeDisabled(),
    )
    expect(sent).toEqual([['POST /admin/orders/7/notifications/resend', undefined]])
    // Just queued: nothing to worry about yet.
    expect(screen.queryByText(/queue/)).toBeNull()
  })

  it('warns when one has waited too long', async () => {
    current = waiting(new Date(Date.now() - 11 * 60_000).toISOString())
    open('/admin/orders/7')

    expect(await screen.findByText(/queue وscheduler/)).toBeVisible()
  })

  it("shows the server's refusal", async () => {
    handlers['POST /admin/orders/7/notifications/resend'] = () =>
      json(429, { code: 'too_many_requests', message: 'محاولات كثيرة. حاول لاحقاً.' })
    const user = open('/admin/orders/7')

    await user.click(await screen.findByRole('button', { name: 'إعادة الإرسال' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'إرسال' }))

    expect(await screen.findByText(/محاولات كثيرة/)).toBeVisible()
  })
})

describe('one order', () => {
  it('shows what the customer typed as text, never as markup', async () => {
    open('/admin/orders/7')

    expect(await screen.findByText('<img src=x onerror=alert(1)>')).toBeVisible()
    expect(screen.getByText('<b>bold</b>')).toBeVisible()
    expect(screen.getByText('<script>x</script>')).toBeVisible()
    expect(document.querySelector('img[src="x"], b, main script')).toBeNull()
  })

  it('shows a square with the name where there is no picture', async () => {
    open('/admin/orders/7')

    const box = await screen.findByRole('img', { name: 'العلبة الصغيرة' })
    expect(box.tagName).toBe('SPAN')
    expect(box).toHaveTextContent('العلبة الصغيرة')
    expect(screen.getByRole('img', { name: 'تمر' }).tagName).toBe('IMG')
  })

  it('moves forward from the status on screen', async () => {
    handlers['PATCH /admin/orders/7/status'] = () =>
      json(200, { data: { ...order, status: 'preparing' } })
    const user = open('/admin/orders/7')

    await user.click(await screen.findByRole('button', { name: 'بدء التجهيز' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'تأكيد' }))

    await screen.findByRole('button', { name: 'خرج للتوصيل' })
    expect(sent).toEqual([
      ['PATCH /admin/orders/7/status', { from: 'confirmed', status: 'preparing' }],
    ])
  })

  it('loads the order again when someone else moved it, and says so', async () => {
    handlers['PATCH /admin/orders/7/status'] = () => {
      current = { ...order, status: 'cancelled' }
      return json(409, { code: 'stale_status', message: 'x' })
    }
    const user = open('/admin/orders/7')

    await user.click(await screen.findByRole('button', { name: 'بدء التجهيز' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'تأكيد' }))

    expect(await screen.findByText(/تغيّرت حالة الطلب من شخص آخر/)).toBeVisible()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'بدء التجهيز' })).toBeNull())
  })

  it('gives staff the way forward and cancelling, not the way back', async () => {
    role = 'staff'
    open('/admin/orders/7')

    expect(await screen.findByRole('button', { name: 'بدء التجهيز' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'إلغاء الطلب' })).toBeVisible()
    expect(screen.queryByRole('button', { name: /تراجع إلى/ })).toBeNull()
  })

  it('reopens a cancelled order for an admin, only with a reason', async () => {
    current = {
      ...order,
      status: 'cancelled',
      history: [
        ...order.history,
        { from: 'confirmed', to: 'cancelled', user: 'ريم', note: null, at: stamp },
      ],
    }
    handlers['PATCH /admin/orders/7/status'] = () => json(200, { data: order })
    const user = open('/admin/orders/7')

    await user.click(await screen.findByRole('button', { name: 'إعادة فتح الطلب («مؤكد»)' }))
    const dialog = screen.getByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('اكتب السبب.')
    expect(sent).toEqual([])

    await user.type(within(dialog).getByRole('textbox'), 'رجع الزبون')
    await user.click(within(dialog).getByRole('button', { name: 'تأكيد' }))
    await waitFor(() =>
      expect(sent).toEqual([
        [
          'PATCH /admin/orders/7/status',
          { from: 'cancelled', status: 'confirmed', note: 'رجع الزبون' },
        ],
      ]),
    )
  })

  it('adds an internal note', async () => {
    handlers['POST /admin/orders/7/notes'] = () => json(201, { data: order })
    const user = open('/admin/orders/7')

    await user.type(await screen.findByRole('textbox', { name: 'ملاحظة داخلية' }), '  يتصل مساءً ')
    await user.click(screen.getByRole('button', { name: 'إضافة الملاحظة' }))

    await waitFor(() =>
      expect(sent).toEqual([['POST /admin/orders/7/notes', { note: 'يتصل مساءً' }]]),
    )
  })

  it('prints an invoice without the internal notes', async () => {
    const print = vi.fn()
    vi.stubGlobal('print', print)
    const user = open('/admin/orders/7/invoice')

    const invoice = await screen.findByRole('article')
    expect(invoice).toHaveTextContent('الدفع عند الاستلام')
    expect(invoice).not.toHaveTextContent('اتصلت بالزبون')
    expect(invoice).not.toHaveTextContent('ريم')
    expect(within(invoice).getByRole('img', { name: 'أورا' })).toHaveAttribute(
      'src',
      '/brand/aura-logo-480.webp',
    )
    await user.click(screen.getByRole('button', { name: 'طباعة' }))
    expect(print).toHaveBeenCalled()
  })

  it('prints a delivery slip without any price, note or staff name', async () => {
    const user = open('/admin/orders/7/invoice')
    await user.click(await screen.findByRole('button', { name: 'إيصال تسليم' }))

    const slip = screen.getByRole('article')
    expect(within(slip).getByRole('heading', { name: 'إيصال تسليم' })).toBeVisible()
    expect(slip.textContent).not.toMatch(/₪|المجموع|الإجمالي|سعر الوحدة|الدفع عند الاستلام/)
    expect(slip).not.toHaveTextContent('اتصلت بالزبون')
    expect(slip).not.toHaveTextContent('ريم')
  })
})

describe('what can be done with an order', () => {
  it.each([
    ['new', ['forward', 'cancel'], ['forward', 'cancel']],
    ['out_for_delivery', ['forward', 'cancel'], ['forward', 'cancel', 'back']],
    ['delivered', [], ['back']],
  ] as const)('from %s', (status, staff, admin) => {
    const of = (isAdmin: boolean) =>
      movesOf({ status, history: [] }, isAdmin).map((move) => move.kind)
    expect(of(false)).toEqual(staff)
    expect(of(true)).toEqual(admin)
  })
})
