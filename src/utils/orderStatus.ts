import type { OrderStatus } from '../api/types'

export const orderStatusLabels: Record<OrderStatus, string> = {
  placed: 'Placed',
  collected: 'Collected',
  cancelled: 'Cancelled',
}
