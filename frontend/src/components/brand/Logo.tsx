import { cn } from '../../lib/cn'

export function Logo({ className }: { className?: string }) {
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
