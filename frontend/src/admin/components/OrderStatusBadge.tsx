import type { OrderStatus } from '../api/types'
import { t } from '../i18n'
import { STATUS_TONES } from '../resources/order'
import { StatusBadge } from './StatusBadge'

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <StatusBadge tone={STATUS_TONES[status]}>{t.orders.statuses[status]}</StatusBadge>
}
