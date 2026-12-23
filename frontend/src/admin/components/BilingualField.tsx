import { get, useFormContext, useWatch } from 'react-hook-form'
import { Field } from '../../components/form/Field'
import { t } from '../i18n'
import { StatusBadge } from './StatusBadge'

const LANGUAGES = [
  { key: 'ar', dir: 'rtl' },
  { key: 'en', dir: 'ltr' },
] as const

/** The same text in both languages, side by side. A missing one is marked before anything is sent. */
export function BilingualField({
  name,
  label,
  multiline = false,
}: {
  name: string
  label: string
  multiline?: boolean
}) {
  const {
    register,
    formState: { errors },
  } = useFormContext()

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className="grid gap-x-4 sm:grid-cols-2">
        {LANGUAGES.map(({ key, dir }) => (
          <LanguageInput
            key={key}
            name={`${name}.${key}`}
            label={t.bilingual[key]}
            of={label}
            dir={dir}
            lang={key}
            multiline={multiline}
            register={register}
            error={(get(errors, `${name}.${key}`) as { message?: string } | undefined)?.message}
          />
        ))}
      </div>
    </fieldset>
  )
}

function LanguageInput({
  name,
  label,
  of,
  dir,
  lang,
  multiline,
  register,
  error,
}: {
  name: string
  label: string
  of: string
  dir: 'rtl' | 'ltr'
  lang: 'ar' | 'en'
  multiline: boolean
  register: ReturnType<typeof useFormContext>['register']
  error?: string
}) {
  const value = useWatch({ name }) as string | undefined
  const id = `field-${name.replace(/\./g, '-')}`
  const Control = multiline ? 'textarea' : 'input'

  return (
    <div className="relative">
      <Field reserve id={id} label={`${label}`} error={error}>
        <Control
          id={id}
          dir={dir}
          lang={lang}
          rows={multiline ? 3 : undefined}
          className="field"
          aria-label={`${of} (${label})`}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          {...register(name)}
        />
      </Field>
      {!value?.trim() && (
        <span className="absolute end-0 top-0">
          <StatusBadge tone="warning">{t.bilingual.missing}</StatusBadge>
        </span>
      )}
    </div>
  )
}
