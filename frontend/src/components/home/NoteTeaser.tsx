import { useSiteContent } from '../../hooks/useSiteContent'
import { ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useInView } from '../../hooks/useInView'
import { useOccasions } from '../../hooks/useOccasions'
import { useHomeContent } from '../../hooks/usePageContent'
import { REDUCED_MOTION, useMediaQuery } from '../../hooks/useMediaQuery'
import { useI18n } from '../../i18n/context'
import { OccasionChip } from '../catalog/OccasionChip'

/** Each note stays this long (the whole loop never waits for the reader). */
export const NOTE_MS = 3000
/** The old note is removed a little after its fade has finished. */
const LEAVE_MS = 1000

type Note = { to: string; text: string; from: string }

/**
 * "A note that sounds like them": a stack of gift cards with a handwritten note. Every 3 seconds the
 * next note comes in (the old one lifts and fades), through every note of every occasion, round and
 * round; the chip of the current occasion follows. Choosing an occasion jumps to its first note and
 * the loop goes on from there. It also rests while it is off screen. It never waits for hover, focus or touch; it stops only while the tab
 * is hidden (and starts a fresh wait on return, with no catching up), and never runs for reduced motion.
 */
export function NoteTeaser() {
  const mark = useSiteContent().markDark?.url ?? '/brand/aura-mark.svg'
  const { lang, t } = useI18n()
  const reduced = useMediaQuery(REDUCED_MOTION)
  const occasions = useOccasions()
  const [pos, setPos] = useState(0)
  const [hidden, setHidden] = useState(() => document.hidden)

  // Notes are written for some occasions (by slug); the chips are those of them the home page lists.
  const home = useHomeContent()
  const words = home.sections.find((section) => section.key === 'notes')
  const sets: Record<string, Note[]> = {}
  for (const note of home.notes)
    (sets[note.occasion] ??= []).push({
      to: note.to[lang],
      text: note.text[lang],
      from: note.from[lang],
    })
  const cta = words?.cta?.[lang]
  const chips = occasions
    .filter((occasion) => occasion.showOnHome && Object.hasOwn(sets, occasion.slug))
    .map((occasion) => ({ key: occasion.slug, label: occasion.name[lang] }))
  const keys = chips.length ? chips.map((chip) => chip.key) : Object.keys(sets)
  const sequence = keys.flatMap((key) => sets[key].map((note) => ({ key, note })))
  // With no note at all nothing is drawn (below, after the hooks).
  const current = sequence[pos % sequence.length] ?? {
    key: '',
    note: { to: '', text: '', from: '' },
  }

  // The note that is leaving stays beside the new one for the length of its fade.
  const [shown, setShown] = useState({ pos, note: current.note })
  const [leaving, setLeaving] = useState<{ pos: number; note: Note } | null>(null)
  if (shown.pos !== pos) {
    setShown({ pos, note: current.note })
    setLeaving(reduced ? null : shown)
  }

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(() => setLeaving(null), LEAVE_MS)
    return () => window.clearTimeout(timer)
  }, [leaving])

  const root = useRef<HTMLElement>(null)
  const inView = useInView(root)
  const running = !reduced && !hidden && inView
  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(
      () => setPos((value) => (value + 1) % (sequence.length || 1)),
      NOTE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [running, pos, sequence.length])

  const choose = (key: string) => {
    if (key === current.key) return
    setPos(sequence.findIndex((item) => item.key === key))
  }

  if (!words || !sequence.length) return null

  return (
    <section ref={root} className="note-teaser" aria-labelledby="note-title">
      <div className="note-copy">
        {words.eyebrow && <p className="eyebrow eyebrow-line">{words.eyebrow[lang]}</p>}
        <h3
          id="note-title"
          className="font-display mt-4 text-3xl leading-tight font-bold text-primary lg:text-[2.375rem]"
        >
          {words.title?.[lang]}
        </h3>
        <p className="mt-3 max-w-md text-base leading-relaxed text-muted-foreground">
          {words.body?.[lang]}
        </p>

        <fieldset className="mt-5 min-h-[6.5rem] border-0 p-0">
          <legend className="sr-only">{t.home.note.occasionLegend}</legend>
          <div className="flex flex-wrap gap-2.5">
            {chips.map((chip) => (
              <OccasionChip
                key={chip.key}
                hole
                pressed={current.key === chip.key}
                onClick={() => choose(chip.key)}
              >
                {chip.label}
              </OccasionChip>
            ))}
          </div>
        </fieldset>

        {cta && (
          <Link to={`/${lang}/build-your-box`} className="btn btn-primary mt-6">
            {cta}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="note-stack">
        <span className="note-back" aria-hidden="true" />
        <span className="note-envelope" aria-hidden="true" />
        <div className="note-front">
          <div className="note-layers" aria-live={reduced ? 'polite' : 'off'}>
            {leaving && (
              <div key={leaving.pos} className="note-layer note-out" aria-hidden="true">
                <p className="note-hand note-to">{leaving.note.to}</p>
                <p className="note-hand note-msg">{leaving.note.text}</p>
                <p className="note-hand note-from">{leaving.note.from}</p>
              </div>
            )}
            <div key={pos} className="note-layer" data-enter={leaving ? 'true' : undefined}>
              <p className="note-hand note-to">{current.note.to}</p>
              <p className="note-hand note-msg">{current.note.text}</p>
              <p className="note-hand note-from">{current.note.from}</p>
            </div>
          </div>
          <span className="note-seal" aria-hidden="true">
            <img src={mark} alt="" width={479} height={542} />
          </span>
        </div>
      </div>
    </section>
  )
}
