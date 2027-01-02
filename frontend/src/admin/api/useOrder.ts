import { useQuery } from '@tanstack/react-query'
import { ORDERS_KEY } from '../resources/order'
import { getOrder } from './orders'

/** One order, always asked again: its status may have moved. Shared by the details and the invoice. */
export function useOrder(id: string) {
  return useQuery({
    queryKey: [...ORDERS_KEY, 'one', id],
    queryFn: ({ signal }) => getOrder(id, signal),
    staleTime: 0,
  })
}
