import { nanoid } from 'nanoid'
import { z } from 'zod'
import { todayInKolkata } from '../utils/date'
import { createSeedData } from './seed'
import type {
  Counter,
  CreateOrderRequest,
  Order,
  OrderLine,
  OrdersPage,
  OrdersQuery,
  PrasadamItem,
  Temple,
} from './types'

const DEFAULT_FAILURE_RATE = 0.1
const DEFAULT_PAGE_SIZE = 10

export function parseFailureRate(value: string | undefined): number {
  if (value === undefined || value.trim() === '') return DEFAULT_FAILURE_RATE
  const rate = Number(value)
  return rate >= 0 && rate <= 1 ? rate : DEFAULT_FAILURE_RATE
}

export const apiConfig = {
  failureRate: parseFailureRate(import.meta.env.VITE_API_FAILURE_RATE),
  minDelay: 200,
  maxDelay: 1000,
}

let data = createSeedData(todayInKolkata())
let ordersByKey = new Map<string, Order>()

export function resetMockData(): void {
  data = createSeedData(todayInKolkata())
  ordersByKey = new Map()
}

async function respond<T>(handler: () => T): Promise<T> {
  const { minDelay, maxDelay } = apiConfig
  const delay = minDelay + Math.random() * (maxDelay - minDelay)
  await new Promise((resolve) => setTimeout(resolve, delay))
  if (Math.random() < apiConfig.failureRate) {
    throw new Error('The server could not be reached. Please try again.')
  }
  return structuredClone(handler())
}

function findTemple(templeId: string): Temple {
  const temple = data.temples.find((entry) => entry.id === templeId)
  if (!temple) throw new Error('Temple not found.')
  return temple
}

export function getTemples(): Promise<Temple[]> {
  return respond(() => data.temples)
}

export function getItems(templeId: string): Promise<PrasadamItem[]> {
  return respond(() => {
    const temple = findTemple(templeId)
    return data.items.filter((item) => item.templeId === temple.id)
  })
}

export function getCounters(templeId: string): Promise<Counter[]> {
  return respond(() => {
    const temple = findTemple(templeId)
    return data.counters.filter((counter) => counter.templeId === temple.id)
  })
}

function toOrderLine(templeId: string, line: CreateOrderRequest['lines'][number]): OrderLine {
  const item = data.items.find((entry) => entry.id === line.itemId && entry.templeId === templeId)
  if (!item) throw new Error('This item is not sold at the selected temple.')
  if (!item.active) throw new Error(`${item.name} is not available right now.`)
  if (!Number.isInteger(line.quantity) || line.quantity < 1) {
    throw new Error(`Quantity of ${item.name} must be a whole number of 1 or more.`)
  }
  return { itemId: item.id, name: item.name, price: item.price, quantity: line.quantity }
}

export function createOrder(request: CreateOrderRequest): Promise<Order> {
  return respond(() => {
    const existing = ordersByKey.get(request.idempotencyKey)
    if (existing) return existing

    const temple = findTemple(request.templeId)
    const counter = data.counters.find(
      (entry) => entry.id === request.counterId && entry.templeId === temple.id,
    )
    if (!counter) throw new Error('This counter does not belong to the selected temple.')
    if (!z.iso.date().safeParse(request.collectionDate).success) {
      throw new Error('Collection date is not a valid date.')
    }
    if (request.collectionDate < todayInKolkata()) {
      throw new Error('Collection date cannot be in the past.')
    }
    if (request.lines.length === 0) throw new Error('Add at least one item to the order.')
    const lines = request.lines.map((line) => toOrderLine(temple.id, line))

    const order: Order = {
      id: nanoid(),
      orderNumber: `PRS-${1001 + data.orders.length}`,
      templeId: temple.id,
      templeName: temple.name,
      counterId: counter.id,
      counterName: counter.name,
      devoteeName: request.devoteeName,
      phone: request.phone,
      collectionDate: request.collectionDate,
      lines,
      total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
      status: 'placed',
      createdAt: new Date().toISOString(),
    }
    data.orders.push(order)
    ordersByKey.set(request.idempotencyKey, order)
    return order
  })
}

function matchesPhone(order: Order, search: string): boolean {
  if (search.trim() === '') return true
  const digits = search.replace(/\D/g, '')
  return digits !== '' && order.phone.replace(/\D/g, '').includes(digits)
}

function byLatestCollection(a: Order, b: Order): number {
  return (
    b.collectionDate.localeCompare(a.collectionDate) || b.createdAt.localeCompare(a.createdAt)
  )
}

export function getOrders(query: OrdersQuery = {}): Promise<OrdersPage> {
  return respond(() => {
    const { collectionDate, status, phone = '' } = query
    const matches = data.orders
      .filter(
        (order) =>
          (!collectionDate || order.collectionDate === collectionDate) &&
          (!status || order.status === status) &&
          matchesPhone(order, phone),
      )
      .sort(byLatestCollection)

    const pageSize = Math.max(1, Math.trunc(query.pageSize ?? DEFAULT_PAGE_SIZE) || DEFAULT_PAGE_SIZE)
    const totalPages = Math.max(1, Math.ceil(matches.length / pageSize))
    const page = Math.min(Math.max(1, Math.trunc(query.page ?? 1) || 1), totalPages)
    const start = (page - 1) * pageSize

    return {
      orders: matches.slice(start, start + pageSize),
      total: matches.length,
      page,
      pageSize,
      totalPages,
    }
  })
}

export function cancelOrder(orderId: string): Promise<Order> {
  return respond(() => {
    const order = data.orders.find((entry) => entry.id === orderId)
    if (!order) throw new Error('Order not found.')
    if (order.status !== 'placed') {
      throw new Error(`Order ${order.orderNumber} is already ${order.status} and cannot be cancelled.`)
    }
    order.status = 'cancelled'
    return order
  })
}
