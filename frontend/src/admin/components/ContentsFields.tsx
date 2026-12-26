import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { t } from '../i18n'
import { BilingualField } from './BilingualField'

const MAX = 30
const icon = 'grid size-11 place-items-center rounded-lg hover:bg-accent disabled:opacity-40'

/** What is in a box: a list of names in both languages, in the order they are shown. */
export function ContentsFields() {
  const { control } = useFormContext()
  const { fields, append, remove, move } = useFieldArray({ control, name: 'contents' })

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="font-serif text-xl font-bold text-primary">{t.products.contents}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t.products.contentsHint}</p>
      <ol className="mt-4 space-y-3">
        {fields.map((field, index) => (
          <li key={field.id} className="rounded-xl border border-border p-3">
            <BilingualField name={`contents.${index}`} label={t.products.item(index + 1)} />
            <div className="flex justify-end gap-1">
              <button
                type="button"
                className={icon}
                aria-label={t.products.moveUp(index + 1)}
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
              >
                <ArrowUp aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                className={icon}
                aria-label={t.products.moveDown(index + 1)}
                disabled={index === fields.length - 1}
                onClick={() => move(index, index + 1)}
              >
                <ArrowDown aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                className={icon}
                aria-label={t.products.removeItem(index + 1)}
                onClick={() => remove(index)}
              >
                <Trash2 aria-hidden className="size-4" />
              </button>
            </div>
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="admin-btn admin-btn-quiet mt-3"
        disabled={fields.length >= MAX}
        onClick={() => append({ ar: '', en: '' })}
      >
        <Plus aria-hidden className="size-4" />
        {t.products.addItem}
      </button>
    </section>
  )
}
