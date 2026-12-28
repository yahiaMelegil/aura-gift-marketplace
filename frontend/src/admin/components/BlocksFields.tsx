import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useFieldArray, useFormContext } from 'react-hook-form'
import { t } from '../i18n'
import { BilingualField } from './BilingualField'

const TYPES = ['heading', 'paragraph', 'list'] as const

/** The parts of a written page: headings, paragraphs and lists of plain text. */
export function BlocksFields() {
  const { control, register } = useFormContext()
  const { fields, append, remove, swap } = useFieldArray({ control, name: 'blocks' })
  const words = t.content

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="font-serif text-xl font-bold text-primary">{words.blocks}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{words.blocksHint}</p>
      {fields.length === 0 && <p className="mt-4 text-sm">{words.blocksEmpty}</p>}
      <ol className="mt-4 space-y-4">
        {fields.map((field, index) => (
          <li key={field.id} className="rounded-xl border border-border p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="flex-1 text-sm font-bold">{words.block(index + 1)}</span>
              <label className="flex items-center gap-2 text-sm">
                {words.blockType}
                <select className="field w-auto" {...register(`blocks.${index}.type`)}>
                  {TYPES.map((type) => (
                    <option key={type} value={type}>
                      {words.blockTypes[type]}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="admin-btn admin-btn-quiet px-3"
                aria-label={words.blockUp(index + 1)}
                disabled={index === 0}
                onClick={() => swap(index, index - 1)}
              >
                <ArrowUp aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-quiet px-3"
                aria-label={words.blockDown(index + 1)}
                disabled={index === fields.length - 1}
                onClick={() => swap(index, index + 1)}
              >
                <ArrowDown aria-hidden className="size-4" />
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-quiet px-3"
                aria-label={words.removeBlock(index + 1)}
                onClick={() => remove(index)}
              >
                <Trash2 aria-hidden className="size-4" />
              </button>
            </div>
            <BilingualField
              name={`blocks.${index}.text`}
              label={words.block(index + 1)}
              multiline
            />
          </li>
        ))}
      </ol>
      <button
        type="button"
        className="admin-btn admin-btn-quiet mt-4"
        onClick={() => append({ type: 'paragraph', text: { ar: '', en: '' } })}
      >
        <Plus aria-hidden className="size-4" />
        {words.addBlock}
      </button>
    </section>
  )
}
