export const ORDER_STATUSES = ['placed', 'collected', 'cancelled'] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export interface Temple {
  id: string
  name: string
  location: string
}

export interface PrasadamItem {
  id: string
  templeId: string
  name: string
  price: number
  active: boolean
}

export interface Counter {
  id: string
  templeId: string
  name: string
}

export interface OrderLine {
  itemId: string
  name: string
  price: number
  quantity: number
}

export interface Order {
  id: string
  orderNumber: string
  templeId: string
  templeName: string
  counterId: string
  counterName: string
  devoteeName: string
  phone: string
  collectionDate: string
  lines: OrderLine[]
  total: number
  status: OrderStatus
  createdAt: string
}

export interface CreateOrderRequest {
  idempotencyKey: string
  templeId: string
  counterId: string
  devoteeName: string
  phone: string
  collectionDate: string
  lines: { itemId: string; quantity: number }[]
}

export interface OrdersQuery {
  collectionDate?: string
  status?: OrderStatus
  phone?: string
  page?: number
  pageSize?: number
}

export interface OrdersPage {
  orders: Order[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}
