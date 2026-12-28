import { t } from '../i18n'

/** What a text of the site may hold: plain words and the one variable. */
export function PlainTextNote() {
  return (
    <div className="rounded-xl border border-secondary bg-accent/60 p-4 text-sm">
      <p>{t.content.plain}</p>
      <p className="mt-1">
        {t.content.placeholder}:{' '}
        <bdi dir="ltr" className="rounded bg-card px-1.5 py-0.5 font-mono font-bold text-primary">
          {'{free_delivery}'}
        </bdi>{' '}
        {t.content.placeholderText}
      </p>
    </div>
  )
}
