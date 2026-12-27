import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useFreshBuilderCatalog } from '../../hooks/useBuilderCatalog'
import { useI18n } from '../../i18n/context'
import { boxProblem, draftFrom } from '../../lib/boxSync'
import { BUILDER_KEY, parseDraft, type CustomBox } from '../../lib/builder'
import type { CartLine } from '../../lib/cart'
import { Dialog } from '../ui/Dialog'

/** Whether the builder holds another unfinished box that opening this one would overwrite. */
function otherDraft(lineId: string) {
  try {
    const draft = parseDraft(JSON.parse(localStorage.getItem(BUILDER_KEY) ?? 'null'))
    return !draft.addedLineId && draft.pkgId !== null && draft.replaces !== lineId
  } catch {
    return false
  }
}

/** Said on a box that cannot be ordered as it is, with the way to complete it. */
export function BoxProblemNotice({ line, box }: { line: CartLine; box: CustomBox }) {
  const { lang, t } = useI18n()
  const catalog = useFreshBuilderCatalog()
  const navigate = useNavigate()
  const [asking, setAsking] = useState(false)
  const [failed, setFailed] = useState(false)
  const problem = catalog && boxProblem(box, catalog)
  if (!catalog || !problem) return null

  const open = () => {
    try {
      localStorage.setItem(BUILDER_KEY, JSON.stringify(draftFrom(line, box, catalog)))
    } catch {
      return setFailed(true)
    }
    navigate(`/${lang}/build-your-box`)
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      <p>{t.cart.problem[problem]}</p>
      <button
        type="button"
        onClick={() => (otherDraft(line.id) ? setAsking(true) : open())}
        className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
      >
        {t.cart.complete}
      </button>
      {failed && (
        <p role="alert" className="basis-full">
          {t.cart.error}
        </p>
      )}
      <Dialog
        open={asking}
        title={t.cart.replaceTitle}
        onClose={() => setAsking(false)}
        actions={
          <>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setAsking(false)}
            >
              {t.cart.replaceCancel}
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={open}>
              {t.cart.replaceConfirm}
            </button>
          </>
        }
      >
        <p>{t.cart.replaceBody}</p>
      </Dialog>
    </div>
  )
}
