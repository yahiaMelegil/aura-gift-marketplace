import { useCallback, useEffect, useRef, useState } from 'react'
import { me } from '../api/auth'

const MINUTE = 60_000
/** The server forgets a token after an hour without a call (docs/backend-design.md, 7.4). */
export const IDLE_LIMIT = 60 * MINUTE
export const WARN_BEFORE = 5 * MINUTE
/** While someone is working, one quiet call this often keeps the server's idle clock moving. */
const KEEP_ALIVE = 10 * MINUTE
const TICK = 15_000

/**
 * Signs out after an hour without a click, tap or key press, and warns five minutes before.
 * While the person is active it pings /me now and then, so the server's own one hour limit
 * (measured from the last call) does not end a session that is being used.
 */
export function useIdleSignOut(enabled: boolean, onIdle: () => void) {
  const [warning, setWarning] = useState(false)
  // Both are set to "now" when the timers start (in the effect below), not while rendering.
  const lastActivity = useRef(0)
  const lastPing = useRef(0)
  const leave = useRef(onIdle)
  useEffect(() => {
    leave.current = onIdle
  })

  const ping = useCallback(() => {
    lastPing.current = Date.now()
    me().catch(() => {
      /* A 401 is handled by the client; a lost connection is retried at the next tick. */
    })
  }, [])

  const stay = useCallback(() => {
    lastActivity.current = Date.now()
    setWarning(false)
    ping()
  }, [ping])

  useEffect(() => {
    if (!enabled) return
    lastActivity.current = Date.now()
    lastPing.current = Date.now()

    const touch = () => {
      // While the warning is up, only the dialog's own button counts: a stray key must not hide it.
      if (Date.now() - lastActivity.current < IDLE_LIMIT - WARN_BEFORE)
        lastActivity.current = Date.now()
    }
    const events = ['pointerdown', 'keydown', 'touchstart'] as const
    events.forEach((name) => window.addEventListener(name, touch, { passive: true }))

    const check = () => {
      const idle = Date.now() - lastActivity.current
      if (idle >= IDLE_LIMIT) {
        leave.current()
      } else if (idle >= IDLE_LIMIT - WARN_BEFORE) {
        setWarning(true)
      } else if (
        lastActivity.current > lastPing.current &&
        Date.now() - lastPing.current >= KEEP_ALIVE
      ) {
        ping()
      }
    }
    const timer = window.setInterval(check, TICK)
    document.addEventListener('visibilitychange', check)

    return () => {
      events.forEach((name) => window.removeEventListener(name, touch))
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [enabled, ping])

  return { warning, stay }
}
