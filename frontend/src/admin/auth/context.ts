import { createContext, useContext } from 'react'
import type { AdminUser } from '../api/types'

/** Why the visitor is on the sign-in page, shown above the form. */
export type Notice = 'expired' | 'idle' | 'signedOut' | null

export interface AuthState {
  /** loading: checking a stored token. unreachable: the server did not answer. */
  status: 'loading' | 'anonymous' | 'authenticated' | 'unreachable'
  user: AdminUser | null
  notice: Notice
  signIn: (email: string, password: string) => Promise<void>
  signOut: (reason?: Exclude<Notice, 'expired' | null>) => Promise<void>
  retry: () => void
  clearNotice: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
