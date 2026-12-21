import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import type { Role } from '../api/types'
import { t } from '../i18n'
import { ForbiddenPage } from '../pages/ForbiddenPage'
import { Unreachable } from '../pages/Unreachable'
import { useAuth } from './context'
import { useCan } from './useCan'

/** Everything inside needs a signed-in user; anyone else goes to the sign-in page and comes back after. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <p role="status" className="grid min-h-[100dvh] place-items-center text-muted-foreground">
        {t.loading}
      </p>
    )
  }
  if (status === 'unreachable') return <Unreachable />
  if (status === 'anonymous') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }
  return children
}

/** A page only some roles may open. The server refuses the others as well. */
export function RequireRole({ role, children }: { role: Role | Role[]; children: ReactNode }) {
  return useCan(role) ? children : <ForbiddenPage />
}
