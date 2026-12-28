import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState, type ReactNode } from 'react'
import {
  FormProvider,
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
} from 'react-hook-form'
import { useBlocker } from 'react-router'
import type { z } from 'zod'
import { ApiError, RULE_CODES } from '../api/client'
import { t } from '../i18n'
import { ConfirmDialog } from './ConfirmDialog'
import { useToast } from './toastContext'

/**
 * The form every editable record uses: validation in the browser, the server's field errors put on their
 * fields, a warning before leaving with unsaved changes, and one save bar.
 */
export function ResourceForm<T extends FieldValues>({
  schema,
  defaultValues,
  onSave,
  children,
  onRefused,
}: {
  schema: z.ZodType<T, T>
  defaultValues: T
  /** Returns the values as the server stored them. */
  onSave: (values: T) => Promise<T>
  children: ReactNode
  /** Also shows a refused save in the shared dialog. */
  onRefused?: (error: ApiError) => void
}) {
  const toast = useToast()
  const [failure, setFailure] = useState<string | null>(null)
  const form = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues as DefaultValues<T>,
  })
  const { isDirty, isSubmitting } = form.formState

  // Signing out (on purpose, idle or expired) is never held back.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty &&
      nextLocation.pathname !== currentLocation.pathname &&
      !nextLocation.pathname.startsWith('/admin/login'),
  )

  // Closing or reloading the tab: only the browser's own warning can stop that.
  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const submit = form.handleSubmit(async (values) => {
    setFailure(null)
    try {
      form.reset(await onSave(values))
      toast.success(t.form.saved)
    } catch (error) {
      if (!(error instanceof ApiError)) return setFailure(t.errors.server)
      onRefused?.(error)
      // A 409 is a form someone else has saved, unless the server gives its own reason.
      if (error.status === 409 && !RULE_CODES.includes(error.code)) {
        // With the shared window, both places say the same thing.
        return setFailure(onRefused ? t.refusal.stale : t.errors.conflict)
      }
      const fields = Object.entries(error.errors)
      fields.forEach(([name, messages], index) =>
        form.setError(name as Path<T>, { message: messages[0] }, { shouldFocus: index === 0 }),
      )
      setFailure(fields.length ? t.form.fix : error.message)
    }
  })

  return (
    <FormProvider {...form}>
      <form onSubmit={submit} noValidate>
        {children}

        <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-border bg-card/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
          {failure && (
            <p role="alert" className="mb-2 text-sm text-destructive">
              {failure}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              className="admin-btn admin-btn-primary"
              disabled={!isDirty || isSubmitting}
            >
              {isSubmitting ? t.form.saving : t.form.save}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-quiet"
              disabled={!isDirty || isSubmitting}
              onClick={() => {
                setFailure(null)
                form.reset()
              }}
            >
              {t.form.undo}
            </button>
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {isDirty ? t.form.unsaved : ''}
            </p>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title={t.form.leaveTitle}
        cancelLabel={t.form.stay}
        confirmLabel={t.form.leave}
        onCancel={() => blocker.reset?.()}
        onConfirm={() => blocker.proceed?.()}
      >
        {t.form.leaveText}
      </ConfirmDialog>
    </FormProvider>
  )
}
