import { cn } from '../../lib/cn'

export function Ribbon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 24"
      className={cn('h-5 w-28 text-secondary', className)}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
    >
      <path d="M0 12h46M74 12h46" />
      <path d="M60 12c-6-8-14-8-14 0s8 8 14 0c6-8 14-8 14 0s-8 8-14 0z" />
      <circle cx="60" cy="12" r="1.6" fill="currentColor" />
    </svg>
  )
}
