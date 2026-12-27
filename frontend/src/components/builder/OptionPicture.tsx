import type { ImgHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

/** An option's picture, or a plain surface of the same size while it has none. */
export function OptionPicture({ src, className, ...rest }: ImgHTMLAttributes<HTMLImageElement>) {
  if (!src) return <span aria-hidden="true" className={cn('block bg-muted', className)} />
  return <img {...rest} src={src} alt={rest.alt ?? ''} className={className} />
}
