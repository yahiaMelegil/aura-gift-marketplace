import { Reveal } from '../motion/Reveal'
import { NoteTeaser } from './NoteTeaser'

/** The note cards on a band of their own, when the admin panel moves them away from the featured boxes. */
export function NotesBand() {
  return (
    <section className="border-y border-border/70 bg-muted/50 py-16 md:py-24">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <Reveal>
          <NoteTeaser />
        </Reveal>
      </div>
    </section>
  )
}
