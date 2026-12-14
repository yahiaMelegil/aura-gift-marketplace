import { delay } from '../../lib/delay'

/** Page header band: masked title reveal, growing gold rule, soft ornamental arches. */
export function PageIntro({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: string
  title: string
  lead?: string
}) {
  return (
    <section className="relative overflow-hidden border-b border-border/70">
      <div className="hero-glow pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -end-20 -top-24 hidden h-[26rem] w-[26rem] rounded-full border border-secondary/30 md:block"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -end-6 -top-10 hidden h-[16rem] w-[16rem] rounded-full border border-secondary/20 md:block"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-7xl px-5 pt-16 pb-14 md:px-10 md:pt-24 md:pb-20">
        <p className="eyebrow eyebrow-line">{eyebrow}</p>
        <h1 className="font-display mt-5 max-w-3xl text-4xl leading-[1.1] text-foreground md:text-6xl">
          <span className="mask-line">
            <span style={delay(120)}>{title}</span>
          </span>
        </h1>
        {lead && (
          <p
            className="hero-fade mt-6 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg"
            style={delay(420)}
          >
            {lead}
          </p>
        )}
      </div>
    </section>
  )
}
