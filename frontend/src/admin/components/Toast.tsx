import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { t } from '../i18n'
import { ToastContext } from './toastContext'

interface Toast {
  id: number
  tone: 'success' | 'error'
  message: string
}

const SUCCESS_MS = 5000

/**
 * Short notices in a corner. A success leaves by itself; an error stays until it is closed. The two live
 * regions are always in the page, so screen readers hear what is added to them.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([])
  const next = useRef(0)
  const timers = useRef(new Set<number>())

  const close = useCallback((id: number) => setList((all) => all.filter((x) => x.id !== id)), [])

  const push = useCallback(
    (tone: Toast['tone'], message: string) => {
      const id = ++next.current
      setList((all) => [...all.slice(-2), { id, tone, message }])
      if (tone === 'success') timers.current.add(window.setTimeout(() => close(id), SUCCESS_MS))
    },
    [close],
  )

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const toasts = useMemo(
    () => ({
      success: (message: string) => push('success', message),
      error: (message: string) => push('error', message),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={toasts}>
      {children}
      <div className="pointer-events-none fixed end-3 bottom-24 z-[80] flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-2">
        {(['success', 'error'] as const).map((tone) => (
          <div
            key={tone}
            aria-live={tone === 'error' ? 'assertive' : 'polite'}
            className="contents"
          >
            {list
              .filter((toast) => toast.tone === tone)
              .map((toast) => (
                <div
                  key={toast.id}
                  className={cn(
                    'pointer-events-auto flex items-center gap-3 rounded-xl border bg-card p-2 ps-4 text-sm shadow-lg',
                    tone === 'error' ? 'border-destructive/50' : 'border-secondary',
                  )}
                >
                  {tone === 'error' ? (
                    <CircleAlert aria-hidden className="size-5 shrink-0 text-destructive" />
                  ) : (
                    <CircleCheck aria-hidden className="size-5 shrink-0 text-primary" />
                  )}
                  <p className="flex-1">{toast.message}</p>
                  <button
                    type="button"
                    aria-label={t.common.close}
                    onClick={() => close(toast.id)}
                    className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-accent"
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                </div>
              ))}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
