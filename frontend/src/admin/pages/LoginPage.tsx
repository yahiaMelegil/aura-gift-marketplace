import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation } from 'react-router'
import { z } from 'zod'
import { Field } from '../../components/form/Field'
import { ApiError } from '../api/client'
import { useAuth } from '../auth/context'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'

const schema = z.object({
  email: z.string().trim().min(1, t.login.emailRequired).pipe(z.email(t.login.emailInvalid)),
  password: z.string().min(1, t.login.passwordRequired),
})
type Values = z.infer<typeof schema>

/** Where to go after signing in: the page that sent the visitor here, if it is inside the panel. */
function destination(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from
  return typeof from === 'string' && from.startsWith('/admin') && !from.startsWith('/admin/login')
    ? from
    : '/admin'
}

export function LoginPage() {
  const { status, notice, signIn, clearNotice } = useAuth()
  const location = useLocation()
  const [shown, setShown] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  useAdminTitle(t.login.title)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } })

  if (status === 'authenticated') return <Navigate to={destination(location.state)} replace />

  const submit = handleSubmit(async ({ email, password }) => {
    setFailure(null)
    clearNotice()
    try {
      await signIn(email, password)
    } catch (error) {
      if (!(error instanceof ApiError)) return setFailure(t.errors.server)
      if (error.isNetwork) return setFailure(t.errors.network)
      if (error.status === 429) return setFailure(t.login.tooMany(error.retryAfter))
      if (error.code === 'invalid_credentials') return setFailure(t.login.wrong)
      if (error.status === 422) {
        // The server's own words for a field the browser check could not know about.
        for (const key of ['email', 'password'] as const) {
          const message = error.errors[key]?.[0]
          if (message) setError(key, { message })
        }
        return setFailure(error.errors.email || error.errors.password ? null : t.errors.server)
      }
      setFailure(t.errors.server)
    }
  })

  const invalid = (key: keyof Values) => ({
    'aria-invalid': !!errors[key],
    'aria-describedby': errors[key] ? `login-${key}-error` : undefined,
  })

  return (
    <main className="grid min-h-[100dvh] place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <img src="/brand/aura-mark.svg" alt="" width={56} height={56} className="size-14" />
          <p className="mt-3 font-serif text-3xl font-bold text-primary">{t.brand}</p>
          <p className="text-sm text-muted-foreground">{t.panel}</p>
        </div>

        <form
          onSubmit={submit}
          noValidate
          aria-labelledby="login-title"
          className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8"
        >
          <h1 id="login-title" className="font-serif text-2xl font-bold">
            {t.login.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.login.intro}</p>

          {notice && !failure && (
            <p
              role="status"
              className="mt-4 rounded-lg border border-border bg-accent px-4 py-3 text-sm text-accent-foreground"
            >
              {t.login.notices[notice]}
            </p>
          )}
          {failure && (
            <p
              role="alert"
              className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              {failure}
            </p>
          )}

          <div className="mt-5 space-y-1">
            <Field reserve id="login-email" label={t.login.email} error={errors.email?.message}>
              <input
                id="login-email"
                type="email"
                inputMode="email"
                autoComplete="username"
                dir="ltr"
                className="field text-right"
                {...invalid('email')}
                {...register('email')}
              />
            </Field>
            <Field
              reserve
              id="login-password"
              label={t.login.password}
              error={errors.password?.message}
            >
              <div className="relative">
                <input
                  id="login-password"
                  type={shown ? 'text' : 'password'}
                  autoComplete="current-password"
                  dir="ltr"
                  className="field pe-12 text-right"
                  {...invalid('password')}
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShown((value) => !value)}
                  aria-label={shown ? t.login.hide : t.login.show}
                  aria-pressed={shown}
                  className="absolute inset-y-0 end-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
                >
                  {shown ? (
                    <EyeOff aria-hidden className="size-5" />
                  ) : (
                    <Eye aria-hidden className="size-5" />
                  )}
                </button>
              </div>
            </Field>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="admin-btn admin-btn-primary mt-3 w-full"
          >
            {isSubmitting ? t.login.submitting : t.login.submit}
          </button>
        </form>
      </div>
    </main>
  )
}
