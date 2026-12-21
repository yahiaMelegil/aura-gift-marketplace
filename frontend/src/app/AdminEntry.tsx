import { Suspense } from 'react'
import { AdminApp } from './lazyPages'

/** /admin/*: outside /:lang, so no curtain, no site header and no footer. */
export function AdminEntry() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh]" aria-busy="true" />}>
      <AdminApp />
    </Suspense>
  )
}
