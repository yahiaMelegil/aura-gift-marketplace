import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { login, logout, me } from '../api/auth'
import { ApiError, onUnauthorized } from '../api/client'
import type { AdminUser } from '../api/types'
import { AuthContext, type AuthState, type Notice } from './context'
import { clearSession, readToken, saveSession } from './session'

/**
 * Holds who is signed in. On start it asks the server about a stored token (`/me`), so a token the server
 * dropped (idle, revoked, account disabled) is never trusted just because it is still in the tab.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthState['status']>(() =>
    readToken() ? 'loading' : 'anonymous',
  )
  const [user, setUser] = useState<AdminUser | null>(null)
  const [notice, setNotice] = useState<Notice>(null)
  const [attempt, setAttempt] = useState(0)
  // The sign-in page must not flash the "expired" notice for a visitor who was never signed in.
  const wasSignedIn = useRef(false)
  // Nothing one account loaded is left for the next one in the same tab.
  const queries = useQueryClient()

  useEffect(() => {
    if (!readToken()) return
    const controller = new AbortController()
    me(controller.signal)
      .then((current) => {
        wasSignedIn.current = true
        setUser(current)
        setStatus('authenticated')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        // A 401 already cleared the session and told the listener below.
        if (error instanceof ApiError && error.isNetwork) setStatus('unreachable')
        else if (!(error instanceof ApiError && error.status === 401)) setStatus('anonymous')
      })
    return () => controller.abort()
  }, [attempt])

  useEffect(
    () =>
      onUnauthorized(() => {
        queries.clear()
        setUser(null)
        setStatus('anonymous')
        setNotice('expired')
      }),
    [queries],
  )

  const signIn = useCallback(async (email: string, password: string) => {
    const session = await login(email, password)
    saveSession(session.token, session.expires_at)
    wasSignedIn.current = true
    setUser(session.user)
    setNotice(null)
    setStatus('authenticated')
  }, [])

  const signOut = useCallback<AuthState['signOut']>(
    async (reason = 'signedOut') => {
      try {
        // The server deletes the token. If it cannot be reached the tab still forgets it.
        await logout()
      } catch {
        /* Nothing more to do. */
      }
      clearSession()
      queries.clear()
      wasSignedIn.current = false
      setUser(null)
      setNotice(reason)
      setStatus('anonymous')
    },
    [queries],
  )

  const retry = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  const clearNotice = useCallback(() => setNotice(null), [])

  const value = useMemo<AuthState>(
    () => ({ status, user, notice, signIn, signOut, retry, clearNotice }),
    [status, user, notice, signIn, signOut, retry, clearNotice],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
