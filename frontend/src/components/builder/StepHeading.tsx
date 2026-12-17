import type { ReactNode } from 'react'

/** Each step starts with this heading. The builder moves focus here when the step changes. */
export function StepHeading({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <>
      <h2 tabIndex={-1} className="font-display text-3xl font-bold outline-none md:text-4xl">
        {children}
      </h2>
      {hint && <p className="mt-2 text-sm text-muted-foreground">{hint}</p>}
    </>
  )
}
