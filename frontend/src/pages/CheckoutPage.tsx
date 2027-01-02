import { zodResolver } from '@hookform/resolvers/zod'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router'
import { z } from 'zod'
import { queryClient } from '../app/queryClient'
import { useDocumentTitle } from '../app/useDocumentTitle'
import { DemoNotice } from '../components/cart/DemoNotice'
import { OrderSummary } from '../components/checkout/OrderSummary'
import { Field } from '../components/form/Field'
import { Dialog } from '../components/ui/Dialog'
import { useCart } from '../hooks/useCart'
import { checkoutWords, type CheckoutWords } from '../i18n/checkout'
import { useI18n } from '../i18n/context'
import {
  ApiFailure,
  PHONE,
  call,
  forgetOrderKey,
  keepReceipt,
  keepTyped,
  lineInputs,
  normalizePhone,
  orderKey,
  readTyped,
  type Area,
  type Problem,
  type Quote,
  type Receipt,
} from '../lib/checkout'
import { clearCart, type CartLine } from '../lib/cart'
import { SHOP_TIME_ZONE, formatMoney, formatNumber } from '../lib/format'
import { plural } from '../lib/plural'

const MAX_DAYS = 90

/** Today in the shop's calendar, plus some days, as the date field writes it. */
function shopDay(ahead = 0) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: SHOP_TIME_ZONE }).format(new Date())
  const day = new Date(`${today}T00:00:00Z`)
  day.setUTCDate(day.getUTCDate() + ahead)
  return day.toISOString().slice(0, 10)
}

function schemaFor(words: CheckoutWords) {
  const text = (max: number) => z.string().trim().min(1, words.required).max(max, words.tooLong)
  const phone = z
    .string()
    .trim()
    .min(1, words.required)
    .refine((value) => PHONE.test(normalizePhone(value)), words.badPhone)

  return z
    .object({
      customer_name: text(120),
      phone,
      same: z.boolean(),
      recipient_name: z.string(),
      recipient_phone: z.string(),
      area_id: z.string().min(1, words.required),
      address: text(500),
      preferred_delivery_date: z
        .string()
        .refine(
          (value) => !value || (value >= shopDay() && value <= shopDay(MAX_DAYS)),
          words.badDate,
        ),
      notes: z.string().trim().max(500, words.tooLong),
      // A trap for scripts: people never see it.
      website: z.string(),
    })
    .superRefine((values, context) => {
      if (values.same) return
      for (const [path, rule] of [
        ['recipient_name', text(120)],
        ['recipient_phone', phone],
      ] as const) {
        const result = rule.safeParse(values[path])
        if (!result.success) {
          context.addIssue({
            code: 'custom',
            path: [path],
            message: result.error.issues[0].message,
          })
        }
      }
    })
}
type Values = z.infer<ReturnType<typeof schemaFor>>

const blank: Values = {
  customer_name: '',
  phone: '',
  same: false,
  recipient_name: '',
  recipient_phone: '',
  area_id: '',
  address: '',
  preferred_delivery_date: '',
  notes: '',
  website: '',
}

type Notice =
  | { kind: 'changed'; problems: Problem[] }
  | { kind: 'price'; from: number; to: number }
  | { kind: 'failed'; text: string }

export function CheckoutPage() {
  const { lang, t } = useI18n()
  const words = checkoutWords[lang]
  const { lines, damaged } = useCart()
  const [done, setDone] = useState(false)
  useDocumentTitle(`${words.title} | ${t.brand}`)

  if (done) return <Navigate to={`/${lang}/order-confirmed`} replace />

  return (
    <div className="mx-auto max-w-7xl px-5 pt-8 pb-16 md:px-10 lg:pt-10">
      <h1 className="font-display text-4xl font-bold text-primary sm:text-5xl">{words.title}</h1>
      <p className="mt-2 text-muted-foreground">{words.lead}</p>
      {lines.length === 0 || damaged ? (
        <div className="mt-8">
          <p>{damaged ? t.cart.damaged : words.empty}</p>
          <Link to={`/${lang}/cart`} className="btn btn-primary mt-4">
            {words.back}
          </Link>
        </div>
      ) : (
        <Checkout lines={lines} words={words} onPlaced={() => setDone(true)} />
      )}
    </div>
  )
}

function Checkout({
  lines,
  words,
  onPlaced,
}: {
  lines: CartLine[]
  words: CheckoutWords
  onPlaced: () => void
}) {
  const { lang } = useI18n()
  const navigate = useNavigate()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [sending, setSending] = useState(false)
  // Set at once, so two quick presses send once.
  const busy = useRef(false)

  const schema = useMemo(() => schemaFor(words), [words])
  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    setError,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { ...blank, ...readTyped() },
  })
  const values = useWatch({ control })
  useEffect(() => keepTyped(getValues()), [values, getValues])

  const areas = useQuery(
    {
      queryKey: ['delivery-areas'],
      queryFn: ({ signal }) => call<Area[]>('/delivery-areas', lang, { signal }),
      staleTime: 0,
      retry: 1,
    },
    queryClient,
  )
  const areaId = areas.data?.find((area) => String(area.id) === values.area_id)?.id ?? null

  // A kept choice that is no longer in the list is asked for again.
  useEffect(() => {
    if (areas.data && values.area_id && areaId === null) setValue('area_id', '')
  }, [areas.data, values.area_id, areaId, setValue])

  const sent = lineInputs(lines)
  const quote = useQuery(
    {
      queryKey: ['quote', sent, areaId],
      queryFn: ({ signal }) =>
        call<Quote>('/quotes', lang, { body: { lines: sent, area_id: areaId }, signal }),
      placeholderData: keepPreviousData,
      staleTime: 0,
      gcTime: 0,
      retry: false,
    },
    queryClient,
  )

  /* The cart, the builder options and the areas are read again, so that the cart can say what changed. */
  const readAgain = () => {
    for (const name of ['products', 'builder', 'delivery-areas']) {
      void queryClient.invalidateQueries({ queryKey: [name] })
    }
  }

  /** What is no longer offered, said in the shared dialog. */
  const changed = (problems: Problem[]) => {
    if (problems.some((problem) => problem.field === 'area_id')) setValue('area_id', '')
    readAgain()
    setNotice({ kind: 'changed', problems })
  }

  const quoteProblems = quote.error instanceof ApiFailure ? quote.error.body.problems : undefined
  useEffect(() => {
    // The server's answer is announced once.
    if (quoteProblems?.length) changed(quoteProblems)
    // Once for each answer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quote.error])

  const priced = quote.data
  const cartTotal = Math.round(lines.reduce((sum, line) => sum + line.price * line.qty, 0) * 100)
  const ready = !!priced && !quote.isPlaceholderData && !quote.isError && areaId !== null
  const differs = !!priced && !quote.isPlaceholderData && priced.subtotal_agorot !== cartTotal
  useEffect(() => {
    if (differs) readAgain()
  }, [differs])

  const place = async (form: Values, total: number) => {
    if (busy.current) return
    busy.current = true
    setSending(true)
    const body = {
      lines: sent,
      area_id: Number(form.area_id),
      customer_name: form.customer_name.trim(),
      phone: normalizePhone(form.phone),
      recipient_name: (form.same ? form.customer_name : form.recipient_name).trim(),
      recipient_phone: normalizePhone(form.same ? form.phone : form.recipient_phone),
      address: form.address.trim(),
      ...(form.preferred_delivery_date && {
        preferred_delivery_date: form.preferred_delivery_date,
      }),
      ...(form.notes.trim() && { notes: form.notes.trim() }),
      lang,
      expected_total_agorot: total,
      ...(form.website && { website: form.website }),
    }
    try {
      const receipt = await call<Receipt>('/orders', lang, { body, key: orderKey(body) })
      keepReceipt({ number: receipt.number, quote: receipt.quote })
      forgetOrderKey()
      keepTyped(null)
      onPlaced()
      clearCart()
    } catch (error) {
      refused(error, total)
    } finally {
      busy.current = false
      setSending(false)
    }
  }

  const refused = (error: unknown, total: number) => {
    const failed = (text: string) => setNotice({ kind: 'failed', text })
    if (!(error instanceof ApiFailure)) return failed(words.network)
    const { status, body, retryAfter } = error
    if (status === 409 && body.code === 'price_changed' && body.quote) {
      readAgain()
      void quote.refetch()
      return setNotice({ kind: 'price', from: total, to: body.quote.total_agorot })
    }
    if (status === 409) {
      forgetOrderKey()
      return failed(words.again)
    }
    if (status === 429) {
      const count = Math.max(Math.ceil(retryAfter / 60), 1)
      const minutes = plural(words.minutes, count, formatNumber(count, lang), lang)
      return failed([body.message, words.wait.replace('%s', minutes)].filter(Boolean).join(' '))
    }
    if (status === 422 && body.problems?.length) return changed(body.problems)
    if (status === 422 && body.errors) {
      const unknown: string[] = []
      for (const [field, messages] of Object.entries(body.errors)) {
        if (field in blank) setError(field as keyof Values, { message: messages[0] })
        else unknown.push(...messages)
      }
      if (unknown.length) failed(unknown.join(' '))
      return
    }
    failed(status >= 500 || !body.message ? words.server : body.message)
  }

  const submit = handleSubmit((form) => {
    if (ready) return place(form, priced.total_agorot)
  })

  const field = (name: keyof Values) => ({
    id: `checkout-${name}`,
    'aria-invalid': !!errors[name],
    'aria-describedby': errors[name] ? `checkout-${name}-error` : undefined,
    ...register(name),
  })
  const labelled = (name: keyof Values, label: string) => ({
    id: `checkout-${name}`,
    label,
    error: errors[name]?.message,
    reserve: true,
  })
  const toCart = () => {
    readAgain()
    navigate(`/${lang}/cart`)
  }
  const nameOf = (problem: Problem) =>
    problem.line === null ? '' : (lines[problem.line]?.name[lang] ?? '')
  const sentence = (problem: Problem) =>
    (
      words.reasons[problem.reason as keyof CheckoutWords['reasons']] ?? words.reasons.other
    ).replace('%s', nameOf(problem))
  const onlyArea =
    notice?.kind === 'changed' && notice.problems.every((problem) => problem.field === 'area_id')
  const money = (agorot: number) => formatMoney(agorot / 100, lang)
  const button = (label: string, onClick: () => void, kind = 'btn-primary') => (
    <button type="button" className={`btn ${kind} btn-sm`} onClick={onClick}>
      {label}
    </button>
  )
  const close = () => setNotice(null)

  return (
    <>
      <DemoNotice className="mt-6" />
      <form
        onSubmit={submit}
        noValidate
        className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start lg:gap-6 [&_.field]:scroll-my-24 [&_.field]:text-base"
      >
        <div className="space-y-5">
          <Group title={words.orderer}>
            <div className="grid gap-x-5 gap-y-1 sm:grid-cols-2">
              <Field {...labelled('customer_name', words.name)}>
                <input autoComplete="name" className="field" {...field('customer_name')} />
              </Field>
              <Field {...labelled('phone', words.phone)}>
                <input
                  type="tel"
                  dir="ltr"
                  autoComplete="tel"
                  className="field"
                  {...field('phone')}
                />
              </Field>
            </div>
          </Group>

          <Group title={words.recipient}>
            <label className="mb-3 flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" className="size-5 accent-primary" {...register('same')} />
              {words.same}
            </label>
            {values.same ? (
              <p className="text-sm text-muted-foreground">{words.sameNote}</p>
            ) : (
              <div className="grid gap-x-5 gap-y-1 sm:grid-cols-2">
                <Field {...labelled('recipient_name', words.name)}>
                  <input autoComplete="off" className="field" {...field('recipient_name')} />
                </Field>
                <Field {...labelled('recipient_phone', words.phone)}>
                  <input
                    type="tel"
                    dir="ltr"
                    autoComplete="off"
                    className="field"
                    {...field('recipient_phone')}
                  />
                </Field>
              </div>
            )}
          </Group>

          <Group title={words.delivery}>
            {areas.isError && (
              <p role="alert" className="mb-3 text-sm text-destructive">
                {words.areasFailed}{' '}
                <button type="button" className="underline" onClick={() => void areas.refetch()}>
                  {words.retry}
                </button>
              </p>
            )}
            <div className="grid gap-x-5 gap-y-1 sm:grid-cols-2">
              <Field {...labelled('area_id', words.area)}>
                {/* Drawn again once the areas are in, so that a kept choice shows. */}
                <select key={areas.data?.length ?? 0} className="field" {...field('area_id')}>
                  <option value="">{words.chooseArea}</option>
                  {areas.data?.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.name[lang]} - {money(area.fee_agorot)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field {...labelled('preferred_delivery_date', words.date)}>
                <input
                  type="date"
                  className="field"
                  min={shopDay()}
                  max={shopDay(MAX_DAYS)}
                  {...field('preferred_delivery_date')}
                />
                <p className="mt-1 text-xs text-muted-foreground">{words.dateHint}</p>
              </Field>
            </div>
            <Field {...labelled('address', words.address)}>
              <textarea
                rows={3}
                autoComplete="street-address"
                placeholder={words.addressHint}
                className="field h-auto resize-none"
                {...field('address')}
              />
            </Field>
            <Field {...labelled('notes', words.notes)}>
              <textarea rows={2} className="field h-auto resize-none" {...field('notes')} />
            </Field>
            <div aria-hidden="true" className="absolute -start-[200vw] h-px w-px overflow-hidden">
              <input tabIndex={-1} autoComplete="off" {...register('website')} />
            </div>
          </Group>
        </div>

        <aside aria-labelledby="checkout-summary" className="lg:sticky lg:top-24">
          <div className="on-dark shadow-luxe-lg rounded-[0.35rem] bg-sidebar p-6 text-sidebar-foreground sm:p-8">
            <h2 id="checkout-summary" className="font-display mb-5 text-2xl font-bold">
              {words.summary}
            </h2>
            {differs && (
              <p role="status" className="mb-4 text-sm text-summary-highlight">
                {words.pricesChanged}
              </p>
            )}
            {priced && <OrderSummary quote={priced} words={words} />}
            {quote.isFetching && !priced && <p role="status">{words.pricing}</p>}
            {quote.isError && !quoteProblems && (
              <p role="alert" className="mt-3 text-sm">
                {words.quoteFailed}{' '}
                <button type="button" className="underline" onClick={() => void quote.refetch()}>
                  {words.retry}
                </button>
              </p>
            )}
            <button
              type="submit"
              // Without an area the press still runs, to point at what is missing.
              disabled={sending || !priced || quote.isError}
              className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-secondary text-sidebar transition-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sending ? words.sending : words.send}
            </button>
            <Link
              to={`/${lang}/cart`}
              className="link-line mt-4 flex min-h-11 items-center justify-center gap-3 text-summary-highlight"
            >
              <ArrowRight className="h-4 w-4 shrink-0 ltr:rotate-180" aria-hidden="true" />
              {words.back}
            </Link>
          </div>
        </aside>
      </form>

      <Dialog
        open={notice?.kind === 'changed'}
        title={words.changedTitle}
        onClose={close}
        actions={onlyArea ? button(words.ok, close) : button(words.toCart, toCart)}
      >
        {notice?.kind === 'changed' && (
          <>
            {!onlyArea && <p className="mb-2">{words.changedBody}</p>}
            <ul className="space-y-2 text-foreground">
              {[...new Set(notice.problems.map(sentence))].map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </>
        )}
      </Dialog>
      <Dialog
        open={notice?.kind === 'price'}
        title={words.priceTitle}
        onClose={close}
        actions={
          <>
            {button(words.priceCancel, close, 'btn-outline')}
            {button(words.priceConfirm, () => {
              if (notice?.kind !== 'price') return
              close()
              void handleSubmit((form) => place(form, notice.to))()
            })}
          </>
        }
      >
        {notice?.kind === 'price' && (
          <p>
            {words.priceBody.replace('%to', money(notice.to)).replace('%from', money(notice.from))}
          </p>
        )}
      </Dialog>
      <Dialog
        open={notice?.kind === 'failed'}
        title={words.failedTitle}
        onClose={close}
        actions={button(words.ok, close)}
      >
        {notice?.kind === 'failed' && <p>{notice.text}</p>}
      </Dialog>
    </>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="shadow-luxe-sm relative rounded-2xl border border-border bg-card p-5 sm:p-7">
      <legend className="sr-only">{title}</legend>
      <h2 aria-hidden="true" className="font-display mb-4 text-2xl font-bold text-primary">
        {title}
      </h2>
      {children}
    </fieldset>
  )
}
