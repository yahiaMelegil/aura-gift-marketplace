/** Gold bow that sits on the hero arch and unties on load (.bow in scenes.css). */
export function HeroBow({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 160" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="hero-bow-gold" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#b98a5e" />
          <stop offset="0.45" stopColor="#f1dcc2" />
          <stop offset="1" stopColor="#d2ac86" />
        </linearGradient>
      </defs>
      <path d="M120 72 C84 14 14 28 26 76 C36 112 100 98 120 72Z" fill="url(#hero-bow-gold)" />
      <path d="M120 72 C156 14 226 28 214 76 C204 112 140 98 120 72Z" fill="url(#hero-bow-gold)" />
      <path
        d="M120 72 C92 40 52 44 50 70"
        fill="none"
        stroke="#b98a5e"
        strokeWidth="1.5"
        opacity="0.6"
      />
      <path
        d="M120 72 C148 40 188 44 190 70"
        fill="none"
        stroke="#b98a5e"
        strokeWidth="1.5"
        opacity="0.6"
      />
      <path d="M112 80 L78 150 L104 140 L116 158 L128 82Z" fill="#b98a5e" />
      <path d="M128 80 L162 150 L136 140 L124 158 L112 82Z" fill="#d2ac86" />
      <ellipse cx="120" cy="76" rx="17" ry="15" fill="#f1dcc2" />
      <ellipse
        cx="120"
        cy="76"
        rx="17"
        ry="15"
        fill="none"
        stroke="#b98a5e"
        strokeWidth="1"
        opacity="0.6"
      />
    </svg>
  )
}
