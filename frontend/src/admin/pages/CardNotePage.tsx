import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { get, useFormContext } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { allOccasions } from '../api/catalog'
import { ApiError } from '../api/client'
import { createNote, getNote, saveNote } from '../api/content'
import type { CardNote, Occasion } from '../api/types'
import { BackLink } from '../components/BackLink'
import { LoadError } from '../components/PageStates'
import { PlainTextNote } from '../components/PlainTextNote'
import { useRefusal } from '../components/refusalContext'
import { ResourceFields } from '../components/ResourceFields'
import { ResourceForm } from '../components/ResourceForm'
import { t } from '../i18n'
import { useAdminTitle } from '../layout/useAdminTitle'
import { notesKey } from '../resources/content'
import { words } from '../resources/rules'
import type { SectionSpec } from '../resources/types'
import { NotFoundPage } from './NotFoundPage'

const required = t.cardNotes.occasionRequired
const schema = z.object({
  occasion_id: z.number({ error: required }).int().min(1, required),
  recipient: words(40),
  body: words(140),
  sender: words(30),
  is_visible: z.boolean(),
})

type Values = z.infer<typeof schema>

const none = { ar: '', en: '' }
const values = (note?: CardNote): Values => ({
  occasion_id: note?.occasion_id ?? 0,
  recipient: note?.recipient ?? none,
  body: note?.body ?? none,
  sender: note?.sender ?? none,
  is_visible: note?.is_visible ?? true,
})

const sections: SectionSpec[] = [
  {
    title: t.cardNotes.body,
    fields: [
      { type: 'bilingual', name: 'recipient', label: t.cardNotes.recipient },
      { type: 'bilingual', name: 'body', label: t.cardNotes.body, multiline: true },
      { type: 'bilingual', name: 'sender', label: t.cardNotes.sender },
      { type: 'checkbox', name: 'is_visible', label: t.cardNotes.visible },
    ],
  },
]

export function CardNotePage() {
  const { id } = useParams()
  const note = useQuery({
    queryKey: [...notesKey, 'one', id],
    queryFn: ({ signal }) => getNote(id!, signal),
    enabled: !!id,
    refetchOnWindowFocus: false,
    gcTime: 0,
  })
  const occasions = useQuery({
    queryKey: ['admin', 'occasions', 'all'],
    queryFn: ({ signal }) => allOccasions(signal),
  })

  const error = note.error ?? occasions.error
  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />
  if (error && !((!id || note.data) && occasions.data)) {
    return (
      <LoadError
        error={error}
        onRetry={() => {
          void note.refetch()
          void occasions.refetch()
        }}
      />
    )
  }
  if ((id && !note.data) || !occasions.data) return <p role="status">{t.loading}</p>
  return <NoteForm key={id ?? 'new'} stored={note.data} occasions={occasions.data} />
}

function OccasionField({ occasions }: { occasions: Occasion[] }) {
  const {
    register,
    formState: { errors },
  } = useFormContext()
  const error = (get(errors, 'occasion_id') as { message?: string } | undefined)?.message

  return (
    <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <label className="block text-sm font-semibold">
        {t.cardNotes.occasion}
        <select
          className="field mt-2 block max-w-sm"
          aria-invalid={!!error}
          aria-describedby={error ? 'occasion-error' : undefined}
          {...register('occasion_id', { valueAsNumber: true })}
        >
          <option value="0">{t.cardNotes.chooseOccasion}</option>
          {occasions.map((occasion) => (
            <option key={occasion.id} value={occasion.id}>
              {occasion.name.ar}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p id="occasion-error" role="alert" className="mt-1 text-xs text-destructive">
          {error}
        </p>
      )}
    </section>
  )
}

function NoteForm({ stored, occasions }: { stored?: CardNote; occasions: Occasion[] }) {
  const title = stored ? t.cardNotes.name(stored.body.ar) : t.cardNotes.add
  useAdminTitle(title)
  const client = useQueryClient()
  const navigate = useNavigate()
  const refuse = useRefusal()
  const seen = useRef(stored?.updated_at)
  const [created, setCreated] = useState<number | null>(null)

  useEffect(() => {
    if (created !== null) void navigate(`/admin/card-notes/${created}`, { replace: true })
  }, [created, navigate])

  return (
    <>
      <BackLink to="/admin/card-notes">{t.cardNotes.back}</BackLink>
      <h1 className="mb-6 font-serif text-3xl font-bold">{title}</h1>
      <ResourceForm<Values>
        schema={schema}
        defaultValues={values(stored)}
        onRefused={refuse}
        onSave={async (next) => {
          const saved = stored
            ? await saveNote(stored.id, { ...next, updated_at: seen.current })
            : await createNote(next)
          seen.current = saved.updated_at
          await client.invalidateQueries({ queryKey: notesKey, refetchType: 'none' })
          if (!stored) setCreated(saved.id)
          return values(saved)
        }}
      >
        <div className="space-y-6">
          <PlainTextNote />
          <OccasionField occasions={occasions} />
          <ResourceFields sections={sections} />
        </div>
      </ResourceForm>
    </>
  )
}
