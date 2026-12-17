import { ArrowUp } from 'lucide-react'
import { REDUCED_MOTION } from '../../hooks/useMediaQuery'

/** Back to the top: a round button with a champagne ring and an arrow. */
export function BackToTop({ label }: { label: string }) {
  const scrollUp = () => {
    const reduced = window.matchMedia(REDUCED_MOTION).matches
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }

  return (
    <button
      type="button"
      onClick={scrollUp}
      aria-label={label}
      title={label}
      className="footer-top"
    >
      <ArrowUp className="h-5 w-5" aria-hidden="true" />
    </button>
  )
}
