import { ArrowUp } from 'lucide-react'
import { REDUCED_MOTION } from '../../hooks/useMediaQuery'

export function BackToTop({ label }: { label: string }) {
  const scrollUp = () => {
    const reduced = window.matchMedia(REDUCED_MOTION).matches
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <button
      type="button"
      onClick={scrollUp}
      className="group inline-flex items-center gap-2 text-xs text-sidebar-foreground/70 transition-colors hover:text-secondary"
    >
      {label}
      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-sidebar-border transition-all duration-500 group-hover:-translate-y-1 group-hover:border-secondary">
        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
    </button>
  )
}
