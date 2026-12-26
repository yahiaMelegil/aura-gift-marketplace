import { useSiteContent } from '../../hooks/useSiteContent'
import { cn } from '../../lib/cn'

/**
 * The AURA logo (Aura-Logo-Smooth): burgundy lettering and a gold ribbon on a transparent
 * background, so it is for light surfaces. Dark surfaces use the typographic AURA name.
 */
export function Logo({ className }: { className?: string }) {
  const { logo, platformName } = useSiteContent()
  return (
    <img
      src={logo?.url ?? '/brand/aura-logo-480.webp'}
      alt={platformName.en}
      width={logo?.width ?? 480}
      height={logo?.height ?? 263}
      className={cn('h-12 w-auto object-contain', className)}
    />
  )
}

/** The A monogram with the ribbon. `light` swaps the burgundy letter for cream, for dark surfaces. */
export function LogoMark({ className, light }: { className?: string; light?: boolean }) {
  const { markLight, markDark } = useSiteContent()
  const uploaded = light ? markLight : markDark
  const builtIn = light ? '/brand/aura-mark-light.svg' : '/brand/aura-mark.svg'
  return (
    <img
      src={uploaded?.url ?? builtIn}
      alt=""
      aria-hidden="true"
      width={uploaded?.width ?? 479}
      height={uploaded?.height ?? 542}
      className={cn('h-8 w-auto object-contain', className)}
    />
  )
}
