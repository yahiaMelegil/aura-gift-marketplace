import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'

export function BackLink({ to, children }: { to: string; children: string }) {
  return (
    <Link to={to} className="admin-btn admin-btn-quiet mb-4">
      <ArrowRight aria-hidden className="size-4" />
      {children}
    </Link>
  )
}
