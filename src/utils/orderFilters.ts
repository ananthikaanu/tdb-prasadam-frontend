import { z } from 'zod'
import { ORDER_STATUSES } from '../api/types'

const orderFiltersSchema = z.object({
  date: z.iso.date().catch(''),
  status: z.enum([...ORDER_STATUSES, '']).catch(''),
  phone: z.string().trim().catch(''),
  page: z.coerce.number().int().min(1).catch(1),
})

export const FILTER_NAVIGATION = 'order-filters'

export type OrderFilters = z.infer<typeof orderFiltersSchema>

export function readOrderFilters(params: URLSearchParams): OrderFilters {
  return orderFiltersSchema.parse(Object.fromEntries(params))
}

export function writeOrderFilters({ date, status, phone, page }: OrderFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (date) params.set('date', date)
  if (status) params.set('status', status)
  if (phone.trim()) params.set('phone', phone.trim())
  if (page > 1) params.set('page', String(page))
  return params
}
