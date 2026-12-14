import { cn } from '../../lib/cn'
import { LogoMark } from './Logo'

/** Rotating wax-seal badge. The ring text is the brand name, the same in both languages. */
export function Seal({ className }: { className?: string }) {
  return (
    <div
      className={cn('h-24 w-24 rounded-full bg-primary shadow-luxe-lg md:h-32 md:w-32', className)}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 200 200"
        className="spin-slow absolute inset-0 h-full w-full text-secondary"
      >
        <defs>
          <path id="aura-seal-ring" d="M100,100 m-76,0 a76,76 0 1,1 152,0 a76,76 0 1,1 -152,0" />
        </defs>
        <text
          fontSize="14"
          fontWeight="500"
          fill="currentColor"
          style={{ fontFamily: 'var(--app-font-sans)' }}
        >
          <textPath href="#aura-seal-ring" textLength="470" lengthAdjust="spacing">
            AURA ◆ GIFTS ◆ AURA ◆ GIFTS ◆ AURA ◆ GIFTS ◆
          </textPath>
        </text>
      </svg>
      <span className="absolute inset-[22%] flex items-center justify-center rounded-full bg-background">
        <LogoMark className="h-[58%] w-[58%]" />
      </span>
    </div>
  )
}
