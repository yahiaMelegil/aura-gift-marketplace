import { useState } from 'react'

/** The order's own copy of a picture, or a square with the name when there is none or it cannot be read. */
export function OrderThumb({ url, name }: { url: string | null; name: string }) {
  const [broken, setBroken] = useState(false)

  if (url && !broken) {
    return (
      <img
        src={url}
        alt={name}
        width={64}
        height={64}
        loading="lazy"
        onError={() => setBroken(true)}
        className="size-16 shrink-0 rounded-lg border border-border object-cover"
      />
    )
  }
  return (
    <span
      role="img"
      aria-label={name}
      className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-border bg-accent p-1 text-center text-[0.65rem] leading-tight text-accent-foreground"
    >
      {name}
    </span>
  )
}
