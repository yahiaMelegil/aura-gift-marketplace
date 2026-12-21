import type { Role } from '../api/types'
import { useAuth } from './context'

/**
 * Whether the signed-in user may see something. Pass the roles that may: `useCan('admin')` is admin only,
 * `useCan(['admin', 'staff'])` is every signed-in user. This only hides what would be refused anyway:
 * the server checks the token's ability and a Policy on every call.
 */
export function useCan(allowed: Role | Role[]): boolean {
  const { user } = useAuth()
  if (!user) return false
  return (Array.isArray(allowed) ? allowed : [allowed]).includes(user.role)
}
