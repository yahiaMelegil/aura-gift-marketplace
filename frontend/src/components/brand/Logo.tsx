import { cn } from '../../lib/cn'

/**
 * The AURA logo (Aura-Logo-Smooth): burgundy lettering and a gold ribbon on a transparent
 * background, so it is for light surfaces. Dark surfaces use the typographic AURA name.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <img
      src="/brand/aura-logo-480.webp"
      alt="AURA"
      width={480}
      height={263}
      className={cn('h-12 w-auto object-contain', className)}
    />
  )
}

/** The A monogram with the ribbon. `light` swaps the burgundy letter for cream, for dark surfaces. */
export function LogoMark({ className, light }: { className?: string; light?: boolean }) {
  return (
    <img
      src={light ? '/brand/aura-mark-light.svg' : '/brand/aura-mark.svg'}
      alt=""
      aria-hidden="true"
      width={479}
      height={542}
      className={cn('h-8 w-auto object-contain', className)}
    />
  )
}
