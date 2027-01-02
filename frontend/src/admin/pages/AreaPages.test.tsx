import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminApp from '../AdminApp'
import type { DeliveryArea, Role } from '../api/types'
import { saveSession } from '../auth/session'

const stamp = '2026-12-30T12:00:00+00:00'
const area: DeliveryArea = {
  id: 1,
  name: { ar: 'نابلس', en: 'Nablus' },
  fee_agorot: 2500,
  is_active: true,
  created_at: stamp,
  updated_at: stamp,
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })
const meta = { current_page: 1, per_page: 25, total: 1, last_page: 1 }

let handlers: Record<string, () => Response>
let role: Role

beforeEach(() => {
  role = 'admin'
  handlers = {
    'GET /admin/auth/me': () => json(200, { data: { id: 1, name: 'ريم', role } }),
    'GET /admin/delivery-areas': () => json(200, { data: [area], meta }),
  }
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init: RequestInit) => {
      const key = `${init.method ?? 'GET'} ${new URL(url).pathname.replace('/api/v1', '')}`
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

describe('delivery areas', () => {
  it('shows the server reason when the last area cannot be hidden', async () => {
    handlers['PATCH /admin/delivery-areas/1/visibility'] = () =>
      json(409, { code: 'last_visible', message: 'يجب أن تبقى منطقة فعّالة واحدة.' })
    const user = open('/admin/delivery-areas')

    await user.click(await screen.findByRole('switch', { name: /نابلس/ }))

    expect(await screen.findByRole('dialog')).toHaveTextContent('يجب أن تبقى منطقة فعّالة واحدة.')
    expect(screen.getByRole('switch', { name: /نابلس/ })).toBeChecked()
  })

  it('are not for staff', async () => {
    role = 'staff'
    open('/admin/delivery-areas')

    expect(await screen.findByRole('heading', { name: 'لا تملك صلاحية' })).toBeVisible()
  })
})
