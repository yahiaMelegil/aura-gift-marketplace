import { useController, useFormContext } from 'react-hook-form'
import { cn } from '../../lib/cn'
import { Field } from '../../components/form/Field'
import { t } from '../i18n'

/* Stored values, not theme styling: the brand's colours and the ones today's cards use. */
const PALETTE = [
  '#710625',
  '#710D2B',
  '#561124',
  '#351E28',
  '#D2AC86',
  '#FFE0A8',
  '#E9B9A6',
  '#F6E9D8',
  '#FBEBE4',
  '#FFFFFF',
]

const HEX = /^#[0-9A-Fa-f]{6}$/

/** A colour: chosen from the palette, from the system's picker, or typed. */
export function ColorField({ name, label }: { name: string; label: string }) {
  const { control } = useFormContext()
  const {
    field: { value, ref, onBlur, onChange },
    fieldState,
  } = useController({ name, control })
  const text = value as string
  const id = `field-${name}`
  const error = fieldState.error?.message

  return (
    <Field reserve id={id} label={label} error={error}>
      <div className="flex gap-2">
        <input
          type="color"
          value={HEX.test(text) ? text.toLowerCase() : '#000000'}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          aria-label={t.builder.pick(label)}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-border bg-card p-1"
        />
        <input
          id={id}
          ref={ref}
          type="text"
          dir="ltr"
          maxLength={7}
          spellCheck={false}
          className="field text-right"
          value={text}
          onBlur={onBlur}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        />
      </div>
      <div role="group" aria-label={label} className="mt-2 flex flex-wrap">
        {PALETTE.map((hex) => {
          const chosen = hex.toLowerCase() === text.toLowerCase()
          return (
            <button
              key={hex}
              type="button"
              aria-label={t.builder.swatch(label, hex)}
              aria-pressed={chosen}
              onClick={() => onChange(hex)}
              className="grid size-11 place-items-center rounded-lg hover:bg-accent"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'size-7 rounded-full border border-foreground/25',
                  chosen && 'ring-2 ring-primary ring-offset-2 ring-offset-card',
                )}
                style={{ backgroundColor: hex }}
              />
            </button>
          )
        })}
      </div>
    </Field>
  )
}
