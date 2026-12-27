import type { CSSProperties } from 'react'
import type { BuilderState } from '../../hooks/useBuilder'
import { useI18n } from '../../i18n/context'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { FLAT_PAPER, IMAGE_SIZES, PHONE_TEXT_AREA } from '../../lib/builderAssets'
import { cn } from '../../lib/cn'
import { CardText } from './CardText'
import { OptionPicture } from './OptionPicture'

/**
 * The big preview: a square photo of the paper with the live text laid on its safe area.
 * It repeats the form next to it, so it is hidden from screen readers.
 */
export function CardPreview({ builder }: { builder: BuilderState }) {
  const { t } = useI18n()
  const { style } = builder
  // On a phone the photo's paper is too small for the text, so the paper itself fills the width.
  const flat = useMediaQuery(FLAT_PAPER)

  return (
    <figure>
      <figcaption className="mb-3 text-sm text-muted-foreground">{t.build.cardPreview}</figcaption>
      <div
        aria-hidden="true"
        className={cn(
          'card-frame relative w-full overflow-hidden rounded-lg',
          flat ? 'aspect-[4/5] shadow-lg shadow-primary/15' : 'aspect-square',
        )}
        style={
          {
            '--card-ink': style.fg,
            ...(flat && {
              background: style.paper ? `${style.bg} url(${style.paper}) center / cover` : style.bg,
            }),
          } as CSSProperties
        }
      >
        {!flat && (
          <OptionPicture
            src={style.preview}
            width={IMAGE_SIZES.cardPreview.width}
            height={IMAGE_SIZES.cardPreview.height}
            className="absolute inset-0 h-full w-full object-contain"
          />
        )}
        <div
          className="absolute"
          style={
            flat
              ? { inset: `${PHONE_TEXT_AREA.top}% ${PHONE_TEXT_AREA.side}%` }
              : {
                  // Physical sides: the photo is not mirrored in Arabic.
                  left: `${style.textArea.left}%`,
                  right: `${style.textArea.right}%`,
                  top: `${style.textArea.top}%`,
                  bottom: `${style.textArea.bottom}%`,
                }
          }
        >
          <CardText builder={builder} scale={flat ? 1.3 : 1} />
        </div>
      </div>
    </figure>
  )
}
