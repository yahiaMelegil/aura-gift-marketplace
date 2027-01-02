import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminApp from '../AdminApp'
import type { Occasion, Product } from '../api/types'
import { saveSession } from '../auth/session'

const stamp = '2026-12-26T10:00:00+00:00'
const product = (id: number, slug: string, ar: string, featured: number | null): Product => ({
  id,
  slug,
  name: { ar, en: slug },
  description: { ar: 'وصف', en: 'Text' },
  price_agorot: 48500,
  badge: null,
  brand: null,
  contents: [],
  is_available: true,
  occasion_ids: [1],
  is_visible: true,
  featured_position: featured,
  media: { gallery: [] },
  created_at: stamp,
  updated_at: stamp,
})
const products = [
  product(1, 'oud-evening', 'مساء العود', 1),
  product(2, 'silk-and-cacao', 'حرير', 2),
  product(3, 'morning-ritual', 'طقس', 3),
  product(4, 'brand-new', 'جديد', null),
]
const occasion: Occasion = {
  id: 1,
  slug: 'thank-you',
  name: { ar: 'شكر', en: 'Thank you' },
  is_visible: true,
  show_on_home: true,
  created_at: stamp,
  updated_at: stamp,
}

const json = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status })
const list = (data: unknown[]) =>
  json(200, { data, meta: { current_page: 1, per_page: 100, total: data.length, last_page: 1 } })

let handlers: Record<string, () => Response>
let sent: [string, unknown][]
let role: 'admin' | 'staff'

beforeEach(() => {
  sent = []
  role = 'admin'
  handlers = {
    'GET /admin/auth/me': () => json(200, { data: { id: 1, name: 'ريم', role } }),
    'GET /admin/products': () => list(products),
    'GET /admin/occasions': () => list([occasion]),
    'GET /admin/occasions/1': () => json(200, { data: occasion }),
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

const table = (name: string) => screen.findByRole('table', { name })

describe('boxes screen', () => {
  it('says which picture a box without uploads uses, and locks the featured ones', async () => {
    open('/admin/products')
    const rows = await table('الصناديق الجاهزة')
    await within(rows).findByText('مساء العود')

    expect(within(rows).getAllByText('يستخدم صورة الموقع الحالية')).toHaveLength(3)
    expect(within(rows).getByText('بدون صورة بعد')).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'إظهار مساء العود' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'حذف مساء العود' })).toBeDisabled()
    expect(screen.getByRole('switch', { name: 'إظهار جديد' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'حذف جديد' })).toBeEnabled()
  })

  it('asks in a dialog before deleting', async () => {
    handlers['DELETE /admin/products/4'] = () => json(204, null)
    const user = userEvent.setup()
    open('/admin/products')

    await user.click(await screen.findByRole('button', { name: 'حذف جديد' }))
    expect(sent).toEqual([])
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'حذف' }))

    await waitFor(() => expect(sent).toEqual([['DELETE /admin/products/4', undefined]]))
  })

  it('saves three different featured boxes in order', async () => {
    handlers['PUT /admin/products/featured'] = () => json(204, null)
    const user = userEvent.setup()
    open('/admin/products')

    const third = await screen.findByRole('combobox', { name: 'المكان 3' })
    await user.selectOptions(third, '1')
    expect(screen.getByRole('alert')).toHaveTextContent('اختر ثلاثة صناديق مختلفة.')
    expect(screen.getByRole('button', { name: 'حفظ المختارات' })).toBeDisabled()

    await user.selectOptions(third, '4')
    await user.click(screen.getByRole('button', { name: 'حفظ المختارات' }))

    await waitFor(() =>
      expect(sent).toEqual([['PUT /admin/products/featured', { ids: [1, 2, 4] }]]),
    )
  })

  it('gives staff the availability switch and nothing that changes a box', async () => {
    role = 'staff'
    handlers['PATCH /admin/products/1/availability'] = () => json(200, { data: products[0] })
    const user = userEvent.setup()
    open('/admin/products')

    await user.click(await screen.findByRole('switch', { name: 'توفر مساء العود' }))

    await waitFor(() =>
      expect(sent).toEqual([['PATCH /admin/products/1/availability', { is_available: false }]]),
    )
    expect(screen.queryByRole('link', { name: 'صندوق جديد' })).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /حذف/ })).not.toBeInTheDocument()
  })

  it('creates a box with an empty badge sent as null, then opens it', async () => {
    const created = { ...product(9, 'gift', 'هدية', null), occasion_ids: [1] }
    handlers['POST /admin/products'] = () => json(201, { data: created })
    handlers['GET /admin/products/9'] = () => json(200, { data: created })
    const user = userEvent.setup()
    const router = open('/admin/products/new')

    await user.type(await screen.findByRole('textbox', { name: 'الاسم (بالعربية)' }), 'هدية')
    await user.type(screen.getByRole('textbox', { name: 'الاسم (بالإنجليزية)' }), 'Gift')
    await user.type(screen.getByRole('textbox', { name: 'الوصف (بالعربية)' }), 'وصف')
    await user.type(screen.getByRole('textbox', { name: 'الوصف (بالإنجليزية)' }), 'Text')
    await user.type(screen.getByRole('textbox', { name: 'السعر' }), '99.5')
    await user.type(screen.getByRole('textbox', { name: 'المعرّف' }), 'gift')
    await user.click(screen.getByRole('checkbox', { name: 'شكر' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/products/9'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(sent[0][1]).toMatchObject({
      price_agorot: 9950,
      badge: null,
      brand: null,
      occasion_ids: [1],
      contents: [],
    })
  })
})

describe('edit form after a switch in the table', () => {
  it('starts from the record as it is now, not from a remembered copy', async () => {
    let stored = products[3]
    handlers['GET /admin/products/4'] = () => json(200, { data: stored })
    handlers['PATCH /admin/products/4/availability'] = () => {
      stored = { ...stored, is_available: false, updated_at: '2026-12-26T11:00:00+00:00' }
      return json(200, { data: stored })
    }
    handlers['PUT /admin/products/4'] = () => json(200, { data: stored })
    handlers['GET /admin/products'] = () => list([...products.slice(0, 3), stored])
    const user = userEvent.setup()
    open('/admin/products')

    // Visit the form once, so there is something to remember.
    await user.click(await screen.findByRole('link', { name: 'تعديل جديد' }))
    await screen.findByRole('checkbox', { name: 'متوفر للطلب' })
    await user.click(screen.getByRole('link', { name: 'العودة إلى الصناديق' }))
    await user.click(await screen.findByRole('switch', { name: 'توفر جديد' }))
    await waitFor(() => expect(screen.getByRole('switch', { name: 'توفر جديد' })).not.toBeChecked())

    await user.click(screen.getByRole('link', { name: 'تعديل جديد' }))
    expect(await screen.findByRole('checkbox', { name: 'متوفر للطلب' })).not.toBeChecked()
    await user.type(screen.getByRole('textbox', { name: 'السعر' }), '0')
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    await waitFor(() => expect(sent.at(-1)?.[0]).toBe('PUT /admin/products/4'))
    expect(sent.at(-1)?.[1]).toMatchObject({
      is_available: false,
      updated_at: '2026-12-26T11:00:00+00:00',
    })
  })
})

describe('occasions screens', () => {
  it('takes an occasion off the home page from the table', async () => {
    handlers['PUT /admin/occasions/1'] = () => json(200, { data: occasion })
    const user = userEvent.setup()
    open('/admin/occasions')

    await user.click(await screen.findByRole('switch', { name: 'شكر في الرئيسية' }))

    await waitFor(() =>
      expect(sent).toEqual([
        [
          'PUT /admin/occasions/1',
          {
            slug: 'thank-you',
            name: occasion.name,
            is_visible: true,
            show_on_home: false,
            updated_at: stamp,
          },
        ],
      ]),
    )
  })

  it('says why an occasion with boxes is not deleted', async () => {
    handlers['DELETE /admin/occasions/1'] = () => json(409, { message: 'x', code: 'conflict' })
    const user = userEvent.setup()
    open('/admin/occasions')

    await user.click(await screen.findByRole('button', { name: 'حذف شكر' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'حذف' }))

    expect(
      await screen.findByText('هذه المناسبة مربوطة بصناديق. أزل الربط من الصناديق أولاً.'),
    ).toBeInTheDocument()
  })

  it('checks the slug before sending', async () => {
    const user = userEvent.setup()
    open('/admin/occasions/new')

    const slug = await screen.findByRole('textbox', { name: 'المعرّف' })
    await user.type(slug, 'Bad Slug')
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    expect(await screen.findByText(/أحرف لاتينية صغيرة وأرقام، تفصلها شرطة/)).toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it('only reads the slug of a stored record', async () => {
    open('/admin/occasions/1')

    const slug = await screen.findByRole('textbox', { name: 'المعرّف' })
    expect(slug).toHaveAttribute('readonly')
    expect(slug).toHaveValue('thank-you')
    expect(screen.getByText(/لا يتغير بعد الإنشاء/)).toBeVisible()
  })

  it('only reads the slug of a stored box', async () => {
    handlers['GET /admin/products/1'] = () => json(200, { data: products[0] })
    open('/admin/products/1')

    expect(await screen.findByRole('textbox', { name: 'المعرّف' })).toHaveAttribute('readonly')
  })
})
