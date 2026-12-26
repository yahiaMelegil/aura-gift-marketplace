import { useWatch } from 'react-hook-form'
import type { TextArea } from '../api/types'
import { t } from '../i18n'

/** Where the writing will sit on the preview picture and in which colour, as the form stands. */
export function CardWritingPreview({ picture }: { picture?: string }) {
  const [area, ink, paper] = useWatch({ name: ['text_area', 'ink_color', 'bg_color'] }) as [
    TextArea,
    string,
    string,
  ]
  // Only a real colour is drawn: half-typed text such as a colour's name is refused on save.
  const drawn = (value: string) => (/^#[0-9A-Fa-f]{6}$/.test(value) ? value : undefined)
  const side = (value: number) => (Number.isFinite(value) ? `${value}%` : '0%')

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="font-serif text-xl font-bold text-primary">{t.builder.preview}</h2>
      <div
        className="relative mt-4 aspect-square w-full max-w-80 overflow-hidden rounded-xl border border-border"
        style={{ backgroundColor: drawn(paper) }}
      >
        {picture && (
          <img src={picture} alt="" className="absolute inset-0 size-full object-cover" />
        )}
        <div
          data-testid="writing-area"
          className="absolute grid place-items-center border-2 border-dashed border-current text-center font-serif text-lg font-bold"
          style={{
            color: drawn(ink),
            top: side(area.top),
            right: side(area.right),
            bottom: side(area.bottom),
            left: side(area.left),
          }}
        >
          {t.builder.sample}
        </div>
      </div>
    </section>
  )
}
