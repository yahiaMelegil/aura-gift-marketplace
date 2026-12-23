import { useState } from 'react'
import { useController, useFormContext } from 'react-hook-form'
import { Field } from '../../components/form/Field'
import { formatShekels, parseShekels } from './money'

/** Typed in shekels, kept in the form as integer agorot (NaN while the text is not an amount). */
export function MoneyField({ name, label }: { name: string; label: string }) {
  const { control } = useFormContext()
  const {
    field: { value: stored, ref, onBlur, onChange: change },
    fieldState,
  } = useController({ name, control })
  const value = stored as number
  const [text, setText] = useState(() => formatShekels(value))
  const [seen, setSeen] = useState(value)

  // The form was reset from outside (after saving): show the new amount.
  if (!Object.is(value, seen)) {
    setSeen(value)
    if (!Object.is(parseShekels(text), value) && Number.isFinite(value)) {
      setText(formatShekels(value))
    }
  }

  const id = `field-${name}`
  const error = fieldState.error?.message

  return (
    <Field reserve id={id} label={label} error={error}>
      <div className="relative">
        <input
          id={id}
          ref={ref}
          type="text"
          inputMode="decimal"
          dir="ltr"
          className="field pe-10 text-right"
          value={text}
          onBlur={onBlur}
          onChange={(event) => {
            setText(event.target.value)
            change(parseShekels(event.target.value))
          }}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 end-0 grid w-10 place-items-center text-muted-foreground"
        >
          ₪
        </span>
      </div>
    </Field>
  )
}
