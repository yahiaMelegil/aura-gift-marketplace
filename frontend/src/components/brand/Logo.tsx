import { cn } from '../../lib/cn'

export function Logo({ className, clear }: { className?: string; clear?: boolean }) {
  // The transparent copy is for light backgrounds: the original file has its own cream square.
  if (clear) {
    return (
      <img
        src="/brand/aura-logo-clear.png"
        alt="AURA"
        width={489}
        height={274}
        className={cn('h-12 w-auto object-contain', className)}
      />
    )
  }
  return (
    <img
      src="/brand/aura-logo.png"
      alt="AURA"
      width={1000}
      height={1000}
      className={cn('h-10 w-auto object-contain', className)}
    />
  )
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <img
      src="/brand/aura-mark.png"
      alt=""
      aria-hidden="true"
      width={256}
      height={256}
      className={cn('h-8 w-8 object-contain', className)}
    />
  )
}
