import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminApp from '../AdminApp'
import type { MenuLink } from '../api/types'
import { saveSession } from '../auth/session'

const link = (id: number, location: MenuLink['location'], ar: string, en: string): MenuLink => ({
  id,
  location,
  route_key: 'about',
  label: { ar, en },
  is_visible: true,
  created_at: '2026-12-23T10:00:00+00:00',
  updated_at: '2026-12-23T10:00:00+00:00',
})
const links = [
  link(1, 'header', 'الرئيسية', 'Home'),
  link(2, 'header', 'عن أورا', 'About'),
  link(3, 'footer', 'تواصل معنا', 'Contact'),
]

const json = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status })

let handlers: Record<string, (body: unknown) => Response>
let sent: [string, unknown][]

beforeEach(() => {
  sent = []
  handlers = {
    'GET /admin/auth/me': () => json(200, { data: { id: 1, name: 'ريم', role: 'admin' } }),
    'GET /admin/menu-links': () => json(200, { data: links }),
  }
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init: RequestInit) => {
      const key = `${init.method ?? 'GET'} ${new URL(url).pathname.replace('/api/v1', '')}`
      const body: unknown = init.body ? JSON.parse(init.body as string) : undefined
      if (init.method !== 'GET') sent.push([key, body])
      if (!handlers[key]) throw new Error(`unexpected request: ${key}`)
      return Promise.resolve(handlers[key](body))
    }),
  )
  saveSession('1|abc', new Date(Date.now() + 8 * 3_600_000).toISOString())
})
afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.clear()
})

function open(path = '/admin/menus') {
  const router = createMemoryRouter([{ path: '/admin/*', Component: AdminApp }], {
    initialEntries: [path],
  })
  render(<RouterProvider router={router} />)
  return router
}

const header = () => screen.findByRole('list', { name: 'روابط الأعلى' })

describe('menus screen', () => {
  it('sends the ids of both menus in the new order', async () => {
    handlers['PUT /admin/menu-links/reorder'] = () => json(204, null)
    open()

    await header()
    await userEvent.setup().click(screen.getByRole('button', { name: 'تحريك عن أورا لأعلى' }))

    expect(await screen.findByText('تم حفظ الترتيب.')).toBeInTheDocument()
    expect(sent).toEqual([['PUT /admin/menu-links/reorder', { ids: [2, 1, 3] }]])
  })

  it('puts the old order back when the server refuses', async () => {
    handlers['PUT /admin/menu-links/reorder'] = () => json(403, { message: 'مرفوض.' })
    open()

    await header()
    await userEvent.setup().click(screen.getByRole('button', { name: 'تحريك عن أورا لأعلى' }))

    expect(await screen.findByText('مرفوض.')).toBeInTheDocument()
    const items = within(await header()).getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('الرئيسية')
  })

  it('hides a link at once', async () => {
    handlers['PATCH /admin/menu-links/3/visibility'] = () =>
      json(200, { data: { ...links[2], is_visible: false } })
    open()

    const toggle = await screen.findByRole('switch', { name: 'إظهار تواصل معنا (روابط الأسفل)' })
    await userEvent.setup().click(toggle)

    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'false'))
    expect(sent[0][1]).toEqual({ is_visible: false })
  })

  it('renames a link, sending back when it was read', async () => {
    handlers['PUT /admin/menu-links/2'] = (body) =>
      json(200, { data: { ...links[1], ...(body as object) } })
    const user = userEvent.setup()
    const router = open()

    await user.click(await screen.findByRole('link', { name: 'تعديل اسم عن أورا (روابط الأعلى)' }))
    const name = await screen.findByRole('textbox', { name: 'النص الظاهر (بالعربية)' })
    await user.clear(name)
    await user.type(name, 'قصتنا')
    await user.click(screen.getByRole('button', { name: 'حفظ' }))

    expect(await screen.findByText('تم الحفظ.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/admin/menus/2')
    expect(sent[0][1]).toMatchObject({
      label: { ar: 'قصتنا', en: 'About' },
      location: 'header',
      route_key: 'about',
      is_visible: true,
      updated_at: links[1].updated_at,
    })
  })
})
