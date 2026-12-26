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
    open('/admin/occasions/1')

    const slug = await screen.findByRole('textbox', { name: 'المعرّف' })
    await user.clear(slug)
    await user.type(slug, 'Bad Slug')
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    expect(await screen.findByText(/أحرف لاتينية صغيرة وأرقام، تفصلها شرطة/)).toBeInTheDocument()
    expect(sent).toEqual([])
  })
})
