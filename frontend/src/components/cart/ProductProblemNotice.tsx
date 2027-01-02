import { useFreshProducts } from '../../hooks/useProducts'
import { useI18n } from '../../i18n/context'
import { productProblem } from '../../lib/boxSync'
import type { CartLine } from '../../lib/cart'

/** Said on a ready-made box that cannot be ordered any more. */
export function ProductProblemNotice({ line }: { line: CartLine }) {
  const { t } = useI18n()
  const products = useFreshProducts()
  const problem = products && productProblem(line, products)
  if (!problem) return null

  return (
    <p className="mt-4 rounded-sm border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
      {t.cart[problem]}
    </p>
  )
}
