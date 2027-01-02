import type { NotificationStatus, Order, OrderNotification, OrderStatus, Role } from '../api/types'

export const ORDERS_KEY = ['admin', 'orders']
export const orderRoles: Role[] = ['admin', 'staff']

export const ORDER_STATUSES: OrderStatus[] = [
  'new',
  'confirmed',
  'preparing',
  'out_for_delivery',
  'delivered',
  'cancelled',
]

export const STATUS_TONES: Record<OrderStatus, 'good' | 'neutral' | 'warning'> = {
  new: 'neutral',
  confirmed: 'neutral',
  preparing: 'neutral',
  out_for_delivery: 'neutral',
  delivered: 'good',
  cancelled: 'warning',
}

export const NOTIFICATION_STATUSES: NotificationStatus[] = ['failed', 'pending', 'sent']

export const NOTIFICATION_TONES: Record<NotificationStatus, 'good' | 'neutral' | 'warning'> = {
  pending: 'neutral',
  sent: 'good',
  failed: 'warning',
}

const minutesWaiting = ({ created_at }: OrderNotification) =>
  (Date.now() - Date.parse(created_at)) / 60_000

/** Waiting far longer than the retries explain at first: the queue or the scheduler is probably down. */
export const isStuck = (entry: OrderNotification) =>
  entry.status === 'pending' && minutesWaiting(entry) > 10

/** Worth asking again in a few seconds: it was queued just now. */
export const isOnItsWay = (entry: OrderNotification | undefined) =>
  entry?.status === 'pending' && minutesWaiting(entry) < 2

export type MoveKind = 'forward' | 'cancel' | 'back' | 'reopen'

export interface Move {
  kind: MoveKind
  to: OrderStatus
}

const FLOW = ORDER_STATUSES.slice(0, 5)

/**
 * What can be done with an order (the server's rules, OrderController): one step forward or cancel for everyone;
 * one step back, or opening a cancelled order where it was, for an admin.
 */
export function movesOf(order: Pick<Order, 'status' | 'history'>, admin: boolean): Move[] {
  const at = FLOW.indexOf(order.status)

  if (at === -1) {
    const before = order.history.findLast(
      (entry) => entry.to === 'cancelled' && entry.from !== 'cancelled',
    )?.from
    return admin && before ? [{ kind: 'reopen', to: before }] : []
  }

  const moves: Move[] = []
  if (at < FLOW.length - 1) {
    moves.push({ kind: 'forward', to: FLOW[at + 1] }, { kind: 'cancel', to: 'cancelled' })
  }
  if (admin && at > 0) moves.push({ kind: 'back', to: FLOW[at - 1] })
  return moves
}
