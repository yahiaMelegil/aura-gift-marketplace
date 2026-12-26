import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminApp from '../AdminApp'
import type { BoxItem, CardStyle, Packaging } from '../api/types'
import { saveSession } from '../auth/session'

const stamp = '2026-12-27T10:00:00+00:00'
const base = { price_agorot: 7500, is_visible: true, created_at: stamp, updated_at: stamp }
const packaging: Packaging = {
  ...base,
  id: 1,
  slug: 'burgundy-rigid',
  name: { ar: 'الصندوق العنابي', en: 'The Burgundy' },
  description: { ar: 'وصف', en: 'Text' },
  capacity: 8,
  media: { image: [] },
}
const item: BoxItem = {
  ...base,
  id: 2,
  slug: 'brand-new',
  name: { ar: 'قطعة', en: 'Piece' },
  kind: null,
  slots: 2,
  is_available: true,
  media: { image: [] },
}
const style: CardStyle = {
  ...base,
  id: 3,
  slug: 'cream',
  name: { ar: 'كريمي', en: 'Cream' },
  bg_color: '#F6E9D8',
  ink_color: '#710D2B',
  text_area: { top: 20, right: 25, bottom: 23, left: 25 },
  media: { paper: [], preview: [] },
}
const refusal = 'هذا آخر تغليف ظاهر، والباني لا يعمل بدونه.'

const json = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status })
const list = (data: unknown[]) =>
  json(200, { data, meta: { current_page: 1, per_page: 25, total: data.length, last_page: 1 } })

let handlers: Record<string, () => Response>
let sent: [string, unknown][]
let role: 'admin' | 'staff'

beforeEach(() => {
  sent = []
  role = 'admin'
  handlers = {
    'GET /admin/auth/me': () => json(200, { data: { id: 1, name: 'ريم', role } }),
    'GET /admin/packagings': () => list([packaging]),
    'GET /admin/packagings/1': () => json(200, { data: packaging }),
    'GET /admin/box-items': () => list([item]),
    'GET /admin/box-items/2': () => json(200, { data: item }),
    'GET /admin/card-styles/3': () => json(200, { data: style }),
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

const lastVisible = () => json(409, { message: refusal, code: 'last_visible' })

describe('the builder screens', () => {
  it.each(['/admin/packagings', '/admin/box-items/new', '/admin/card-styles/order'])(
    'are not for staff: %s',
    async (path) => {
      role = 'staff'
      open(path)
      expect(await screen.findByText('لا تملك صلاحية')).toBeInTheDocument()
      expect(screen.queryByRole('link', { name: 'التغليف' })).not.toBeInTheDocument()
    },
  )

  it("says why the last one cannot be hidden or deleted, in the server's words", async () => {
    handlers['PATCH /admin/packagings/1/visibility'] = lastVisible
    handlers['DELETE /admin/packagings/1'] = lastVisible
    const user = userEvent.setup()
    open('/admin/packagings')
    const toggle = await screen.findByRole('switch', { name: 'إظهار الصندوق العنابي' })

    await user.click(toggle)
    expect(await screen.findByText(refusal)).toBeInTheDocument()
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'))

    await user.click(screen.getByRole('button', { name: 'إغلاق' }))
    await user.click(screen.getByRole('button', { name: 'حذف الصندوق العنابي' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'حذف' }))
    expect(await screen.findByText(refusal)).toBeInTheDocument()
  })

  it('shows the same reason when the form hides the last one', async () => {
    handlers['PUT /admin/packagings/1'] = lastVisible
    const user = userEvent.setup()
    open('/admin/packagings/1')

    await user.click(await screen.findByRole('checkbox', { name: 'ظاهر في الباني' }))
    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(refusal)
  })

  it('keeps capacity between 1 and 30 before anything is sent', async () => {
    const user = userEvent.setup()
    open('/admin/packagings/1')
    const capacity = await screen.findByLabelText('السعة (خانات)')

    for (const value of ['0', '31', '2.5']) {
      await user.clear(capacity)
      await user.type(capacity, value)
      await user.click(screen.getByRole('button', { name: 'حفظ' }))
      expect(await screen.findByText('رقم صحيح من 1 إلى 30.')).toBeInTheDocument()
    }
    expect(sent).toEqual([])
  })

  it('switches availability by saving the whole piece, with no kind sent as null', async () => {
    handlers['PUT /admin/box-items/2'] = () => json(200, { data: item })
    const user = userEvent.setup()
    open('/admin/box-items')

    await user.click(await screen.findByRole('switch', { name: 'توفر قطعة' }))
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0][1]).toMatchObject({
      slug: 'brand-new',
      slots: 2,
      kind: null,
      is_available: false,
      updated_at: stamp,
    })
    // A piece the site has no picture of shows none, never a broken one.
    expect(screen.getByText('بدون صورة بعد')).toBeInTheDocument()
  })

  it('picks a colour from the palette and moves the writing area with the margins', async () => {
    handlers['PUT /admin/card-styles/3'] = () => json(200, { data: style })
    const user = userEvent.setup()
    open('/admin/card-styles/3')

    await user.click(await screen.findByRole('button', { name: 'لون الحبر: #710625' }))
    const top = screen.getByLabelText('من الأعلى ٪')
    await user.clear(top)
    await user.type(top, '30')
    expect(screen.getByTestId('writing-area')).toHaveStyle({ top: '30%', color: '#710625' })

    await user.click(screen.getByRole('button', { name: 'حفظ' }))
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0][1]).toMatchObject({
      ink_color: '#710625',
      text_area: { top: 30, right: 25, bottom: 23, left: 25 },
    })
  })

  it('refuses a colour that is not one, and margins that leave no room', async () => {
    const user = userEvent.setup()
    open('/admin/card-styles/3')

    const paper = await screen.findByRole('textbox', { name: 'لون الورق' })
    await user.clear(paper)
    await user.type(paper, 'red')
    const bottom = screen.getByLabelText('من الأسفل ٪')
    await user.clear(bottom)
    await user.type(bottom, '80')
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    expect(await screen.findByText(/لون بصيغة/)).toBeInTheDocument()
    expect(screen.getByText('هوامش الكتابة لا تترك مكاناً على البطاقة.')).toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it("offers the site's own pictures until one is uploaded, and takes JPEG too", async () => {
    open('/admin/card-styles/3')
    const preview = await screen.findByRole('group', { name: 'صورة المعاينة' })

    expect(within(preview).getByRole('img')).toHaveAttribute(
      'src',
      '/images/builder/cards/classic-cream-preview.webp',
    )
    expect(within(preview).getByText(/الحد الأدنى 640×640 بكسل/)).toBeInTheDocument()
    expect(within(preview).getByLabelText('ملف صورة المعاينة')).toHaveAttribute(
      'accept',
      'image/png,image/webp,image/jpeg',
    )
  })
})
