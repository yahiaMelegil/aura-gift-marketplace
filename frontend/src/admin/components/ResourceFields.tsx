import { get, useFormContext } from 'react-hook-form'
import { Field } from '../../components/form/Field'
import type { FieldSpec, SectionSpec } from '../resources/types'
import { BilingualField } from './BilingualField'
import { MoneyField } from './MoneyField'

/** Draws the sections of a resource description inside a ResourceForm. */
export function ResourceFields({ sections }: { sections: SectionSpec[] }) {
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
                <FieldControl field={field} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

function FieldControl({ field }: { field: FieldSpec }) {
  const {
    register,
    formState: { errors },
  } = useFormContext()

  if (field.type === 'bilingual') {
    return <BilingualField name={field.name} label={field.label} multiline={field.multiline} />
  }
  if (field.type === 'money') return <MoneyField name={field.name} label={field.label} />

  const id = `field-${field.name}`
  const error = (get(errors, field.name) as { message?: string } | undefined)?.message

  return (
    <Field reserve id={id} label={field.label} error={error}>
      <input
        id={id}
        type={field.inputType ?? 'text'}
        dir={field.ltr ? 'ltr' : undefined}
        className={field.ltr ? 'field text-right' : 'field'}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        {...register(field.name)}
      />
    </Field>
  )
}
