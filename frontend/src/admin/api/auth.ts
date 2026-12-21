import { request } from './client'
import type { AdminUser, Session } from './types'

export const login = (email: string, password: string) =>
  request<Session>('/admin/auth/login', { method: 'POST', body: { email, password }, auth: false })

export const me = (signal?: AbortSignal) => request<AdminUser>('/admin/auth/me', { signal })

export const logout = () => request<void>('/admin/auth/logout', { method: 'POST' })

export const changePassword = (current_password: string, password: string) =>
  request<void>('/admin/auth/password', { method: 'PUT', body: { current_password, password } })
