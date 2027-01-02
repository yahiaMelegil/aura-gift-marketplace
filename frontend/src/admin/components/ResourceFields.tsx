import { get, useFormContext } from 'react-hook-form'
import { Field } from '../../components/form/Field'
import { cn } from '../../lib/cn'
import { t } from '../i18n'
import type { FieldSpec, SectionSpec } from '../resources/types'
import { BilingualField } from './BilingualField'
import { ColorField } from './ColorField'
import { MoneyField } from './MoneyField'

/** Draws the sections of a resource description inside a ResourceForm. */
export function ResourceFields({
  sections,
  existing = false,
}: {
  sections: SectionSpec[]
  /** A stored record: what is set once can only be read. */
  existing?: boolean
}) {
  return (
    <div className="space-y-6">
      {sections.map((section) => (
        <section
          key={section.title}
          className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
        >
          <h2 className="font-serif text-xl font-bold text-primary">{section.title}</h2>
          {section.hint && <p className="mt-1 text-sm text-muted-foreground">{section.hint}</p>}
          <div className="mt-4 grid gap-x-4 gap-y-2 sm:grid-cols-2">
            {section.fields.map((field) => (
              <div
                key={field.name}
                className={field.type === 'bilingual' ? 'sm:col-span-2' : undefined}
              >
                <FieldControl field={field} existing={existing} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function FieldControl({ field, existing }: { field: FieldSpec; existing: boolean }) {
  const {
    register,
    formState: { errors },
  } = useFormContext()

  if (field.type === 'bilingual') {
    return (
      <BilingualField
        name={field.name}
        label={field.label}
        multiline={field.multiline}
        optional={field.optional}
        hint={field.hint}
      />
    )
  }
  if (field.type === 'money') return <MoneyField name={field.name} label={field.label} />
  if (field.type === 'color') return <ColorField name={field.name} label={field.label} />

  const id = `field-${field.name}`
  if (field.type === 'checkbox') {
    const message = (get(errors, field.name) as { message?: string } | undefined)?.message
    return (
      <div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-[hsl(var(--primary))]"
            disabled={field.locked}
            aria-describedby={message || field.hint ? `${id}-note` : undefined}
            {...register(field.name)}
          />
          {field.label}
        </label>
        {(message || field.hint) && (
          <p
            id={`${id}-note`}
            role={message ? 'alert' : undefined}
            className={message ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}
          >
            {message ?? field.hint}
          </p>
        )}
      </div>
    )
  }
  const error = (get(errors, field.name) as { message?: string } | undefined)?.message

  if (field.type === 'number') {
    return (
      <Field reserve id={id} label={field.label} error={error}>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          dir="ltr"
          min={field.min}
          max={field.max}
          className="field text-right"
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          {...register(field.name, { valueAsNumber: true })}
        />
        {field.hint && <p className="mt-1 text-xs text-muted-foreground">{field.hint}</p>}
      </Field>
    )
  }

  const readOnly = existing && !!field.setOnce
  const hint = readOnly ? t.records.fixedSlug : field.hint

  return (
    <Field reserve id={id} label={field.label} error={error}>
      <input
        id={id}
        type={field.inputType ?? 'text'}
        dir={field.ltr ? 'ltr' : undefined}
        readOnly={readOnly}
        className={cn('field', field.ltr && 'text-right', readOnly && 'bg-accent')}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...register(field.name)}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </Field>
  )
}
