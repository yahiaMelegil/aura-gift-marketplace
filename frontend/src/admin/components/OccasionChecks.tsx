import { useFormContext } from 'react-hook-form'
import type { Occasion } from '../api/types'
import { t } from '../i18n'

/** The occasions a box belongs to. */
export function OccasionChecks({ occasions }: { occasions: Occasion[] }) {
  const { register } = useFormContext()

  return (
    <fieldset className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <legend className="float-start mb-3 w-full font-serif text-xl font-bold text-primary">
        {t.products.occasions}
      </legend>
      <div className="clear-both grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
        {occasions.map((occasion) => (
          <label key={occasion.id} className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              value={String(occasion.id)}
              className="size-5 accent-[hsl(var(--primary))]"
              {...register('occasion_ids')}
            />
            {occasion.name.ar}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
