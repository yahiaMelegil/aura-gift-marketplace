import type { NotificationStatus } from '../api/types'
import { t } from '../i18n'
import { NOTIFICATION_TONES } from '../resources/order'
import { StatusBadge } from './StatusBadge'

export function NotificationBadge({ status }: { status: NotificationStatus }) {
  return (
    <StatusBadge tone={NOTIFICATION_TONES[status]}>{t.orders.notify.statuses[status]}</StatusBadge>
  )
}
