export type Role = 'admin' | 'staff'

export interface AdminUser {
  id: number
  name: string
  email: string
  role: Role
  is_active: boolean
}

export interface Session {
  token: string
  expires_at: string
  user: AdminUser
}
