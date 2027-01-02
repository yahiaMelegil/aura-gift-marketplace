import { zodResolver } from '@hookform/resolvers/zod'
import { Info, Send } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { useI18n } from '../../i18n/context'
import { DemoNotice } from '../cart/DemoNotice'
import { Field } from '../form/Field'

export function ContactForm() {
  const { t } = useI18n()
  const [notSent, setNotSent] = useState(false)

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(1, t.contact.required),
        email: z.string().trim().min(1, t.contact.required).pipe(z.email(t.contact.invalidEmail)),
        phone: z.string().trim(),
        topic: z.string(),
        message: z.string().trim().min(1, t.contact.required),
      }),
    [t],
  )
  type Values = z.infer<typeof schema>

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', topic: t.contact.topics[0], message: '' },
  })

  // Phase 1 has no backend: nothing is sent, and the page says so instead of pretending.
  const submit = handleSubmit(() => setNotSent(true))
  const invalid = (key: keyof Values) => ({
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `contact-${key}-error` : undefined,
  })

  return (
    <form
      onSubmit={submit}
      onChange={() => setNotSent(false)}
      noValidate
      className="shadow-luxe-sm rounded-2xl border border-border bg-card p-5 sm:p-7 [&_.field]:scroll-my-24 [&_.field]:text-base"
    >
      <DemoNotice className="mb-5" />
      <div className="grid gap-x-5 gap-y-1 sm:grid-cols-2">
        <Field reserve id="contact-name" label={t.contact.name} error={errors.name?.message}>
          <input
            id="contact-name"
            autoComplete="name"
            className="field"
            {...invalid('name')}
            {...register('name')}
          />
        </Field>
        <Field reserve id="contact-email" label={t.contact.email} error={errors.email?.message}>
          <input
            id="contact-email"
            type="email"
            dir="ltr"
            autoComplete="email"
            className="field"
            {...invalid('email')}
            {...register('email')}
          />
        </Field>
        <Field reserve id="contact-phone" label={t.contact.phone}>
          <input
            id="contact-phone"
            type="tel"
            dir="ltr"
            autoComplete="tel"
            className="field"
            {...register('phone')}
          />
        </Field>
        <Field reserve id="contact-topic" label={t.contact.topic}>
          <select id="contact-topic" className="field" {...register('topic')}>
            {t.contact.topics.map((topic) => (
              <option key={topic}>{topic}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field reserve id="contact-message" label={t.contact.message} error={errors.message?.message}>
        <textarea
          id="contact-message"
          rows={6}
          className="field h-auto resize-none"
          {...invalid('message')}
          {...register('message')}
        />
      </Field>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
        <button
          type="submit"
          disabled={isSubmitting}
          aria-describedby="contact-unavailable"
          className="btn btn-primary scroll-my-24 max-sm:w-full"
        >
          <Send className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
          {t.contact.send}
        </button>
        <p id="contact-unavailable" className="text-sm text-muted-foreground">
          {t.contact.unavailable}
        </p>
      </div>
      <div aria-live="polite">
        {notSent && (
          <div className="mt-4 flex gap-3 rounded-lg border border-secondary bg-background p-4 text-sm animate-in fade-in slide-in-from-bottom-2 duration-500">
            <Info className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <p className="font-medium">{t.contact.notSentTitle}</p>
              <p className="mt-1 text-muted-foreground">{t.contact.notSentBody}</p>
            </div>
          </div>
        )}
      </div>
    </form>
  )
}
