import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { queryClient } from '../app/queryClient'
import { routes } from '../app/routes'
import { forgetOrderKey, keepTyped, normalizePhone, uuid } from '../lib/checkout'
import { addToCart, loadCart } from '../lib/cart'

const areas = [{ id: 3, name: { ar: 'نابلس', en: 'Nablus' }, fee_agorot: 2500 }]
const quoteOf = (unit: number, fee: number | null) => ({
  lines: [
    {
      type: 'product',
      name: { ar: 'مساء العود', en: 'Oud Evening' },
      unit_price_agorot: unit,
      qty: 1,
      line_total_agorot: unit,
    },
  ],
  subtotal_agorot: unit,
  delivery_fee_agorot: fee,
  total_agorot: unit + (fee ?? 0),
})

interface Sent {
  body: Record<string, unknown>
  headers: Record<string, string>
}
let orders: Sent[]
let unit: number
let quoteAnswer: ((areaId: number | null) => Response) | null
let orderAnswers: (() => Response | Promise<never>)[]

const json = (status: number, body: unknown, headers?: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers })
const placed = (total = 48500) =>
  json(201, { data: { number: 'AURA-2026-000009', quote: quoteOf(total, 2500) } })

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  queryClient.clear()
  keepTyped(null)
  forgetOrderKey()
  orders = []
  unit = 48500
  quoteAnswer = null
  orderAnswers = []
  vi.mocked(fetch).mockImplementation((input, init) => {
    const url = String(input)
    const body = init?.body ? (JSON.parse(init.body as string) as Record<string, unknown>) : {}
    if (url.endsWith('/delivery-areas')) return Promise.resolve(json(200, { data: areas }))
    if (url.endsWith('/quotes')) {
      const area = body.area_id as number | null
      return Promise.resolve(
        quoteAnswer?.(area) ?? json(200, { data: quoteOf(unit, area ? 2500 : null) }),
      )
    }
    if (url.endsWith('/orders')) {
      orders.push({ body, headers: init!.headers as Record<string, string> })
      const answer = orderAnswers.shift()
      return Promise.resolve(answer ? answer() : placed())
    }
    return Promise.reject(new Error('offline'))
  })
  addToCart({ id: 'oud-evening', name: { ar: 'مساء العود', en: 'Oud Evening' }, price: 485 })
})

async function open(lang = 'en') {
  const router = createMemoryRouter(routes, { initialEntries: [`/${lang}/checkout`] })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1 })
  return { user: userEvent.setup(), router }
}
const send = () => screen.getByRole('button', { name: 'Place order' })

async function fill(user: ReturnType<typeof userEvent.setup>, same = true) {
  const [name] = screen.getAllByLabelText('Name')
  await user.type(name, 'Lina')
  await user.type(screen.getAllByLabelText('Phone number')[0], '٠٥٩٩ ١٢٣-٤٥٦')
  if (same) await user.click(screen.getByRole('checkbox', { name: 'I am the recipient' }))
  await screen.findByRole('option', { name: /Nablus/ })
  await user.selectOptions(screen.getByRole('combobox', { name: 'Area' }), '3')
  await user.type(screen.getByLabelText('Address'), 'Faisal street')
  await screen.findByText(/510\.00/)
}

describe('checkout', { timeout: 20_000 }, () => {
  it('asks for what is missing and sends nothing', async () => {
    const { user } = await open()
    await screen.findAllByText(/485\.00/)
    await user.click(send())

    expect(await screen.findAllByText('This field is required')).toHaveLength(6)
    expect(orders).toEqual([])
  })

  it('places the order: slugs only, the quoted total, a key, and the recipient as the orderer', async () => {
    const { user } = await open()
    await fill(user)
    await user.click(send())

    expect(await screen.findByText('AURA-2026-000009')).toBeInTheDocument()
    expect(orders).toHaveLength(1)
    expect(orders[0].body).toEqual({
      lines: [{ type: 'product', product: 'oud-evening', qty: 1 }],
      area_id: 3,
      customer_name: 'Lina',
      phone: '0599123456',
      recipient_name: 'Lina',
      recipient_phone: '0599123456',
      address: 'Faisal street',
      lang: 'en',
      expected_total_agorot: 51000,
    })
    expect(orders[0].headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/)
    expect(loadCart()).toEqual([])
    expect(JSON.stringify(localStorage)).not.toContain('Faisal')
    expect(JSON.stringify(sessionStorage)).not.toContain('Faisal')
  })

  it('keeps the key when the same order is sent again after a lost answer', async () => {
    orderAnswers = [() => Promise.reject(new TypeError('offline'))]
    const { user } = await open()
    await fill(user)
    await user.click(send())
    const dialog = await screen.findByRole('dialog', { name: 'The order was not sent' })
    await user.click(within(dialog).getByRole('button', { name: 'OK' }))
    await user.click(send())

    await screen.findByText('AURA-2026-000009')
    expect(orders[1].headers['Idempotency-Key']).toBe(orders[0].headers['Idempotency-Key'])
  })

  it('asks before placing at a changed total, with another key', async () => {
    orderAnswers = [
      () => {
        unit = 50000
        return json(409, { code: 'price_changed', message: 'x', quote: quoteOf(50000, 0) })
      },
    ]
    const { user } = await open()
    await fill(user)
    await user.click(send())

    const dialog = await screen.findByRole('dialog', { name: 'The total changed' })
    expect(dialog).toHaveTextContent(/500\.00.*510\.00/)
    await user.click(within(dialog).getByRole('button', { name: /Place it with the new total/ }))

    await screen.findByText('AURA-2026-000009')
    expect(orders[1].body.expected_total_agorot).toBe(50000)
    expect(orders[1].headers['Idempotency-Key']).not.toBe(orders[0].headers['Idempotency-Key'])
  })

  it('names what is no longer offered and leads back to the cart', async () => {
    quoteAnswer = () =>
      json(422, {
        message: 'x',
        problems: [{ line: 0, field: 'lines.0.product', reason: 'product_unavailable' }],
      })
    const { user, router } = await open()

    const dialog = await screen.findByRole('dialog', { name: 'Something changed' })
    expect(dialog).toHaveTextContent('Oud Evening: sold out for now.')
    await user.click(within(dialog).getByRole('button', { name: 'Back to the cart' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/en/cart'))
    expect(loadCart()).toHaveLength(1)
  })

  it("puts the server's field errors on their fields", async () => {
    orderAnswers = [() => json(422, { message: 'x', errors: { phone: ['Check the phone.'] } })]
    const { user } = await open()
    await fill(user)
    await user.click(send())

    expect(await screen.findByText('Check the phone.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it("says how long to wait after too many orders, in the server's words", async () => {
    orderAnswers = [() => json(429, { message: 'Too many orders.' }, { 'Retry-After': '540' })]
    const { user } = await open()
    await fill(user)
    await user.click(send())

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('Too many orders. You can try again in about 9 minutes.')
  })

  it('says it in Arabic, with the warning not to enter real data', async () => {
    await open('ar')

    expect(screen.getByRole('heading', { level: 1, name: 'إتمام الطلب' })).toBeInTheDocument()
    expect(screen.getByText('نسخة تجريبية: لا تُدخل بيانات حقيقية.')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'المستلم هو أنا' })).not.toBeChecked()
  })
})

describe('what is sent', () => {
  it('reads phones as the server does', () => {
    expect(normalizePhone('+970 (59) ۹۹-١٢.34')).toBe('+97059991234')
  })

  it('makes a version 4 id without a secure context', () => {
    expect(uuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  })
})
