import { addDays, format, parseISO } from 'date-fns'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { todayInKolkata } from '../utils/date'
import {
  apiConfig,
  cancelOrder,
  createOrder,
  getCounters,
  getItems,
  getOrders,
  getTemples,
  parseFailureRate,
} from './mockApi'
import type { CreateOrderRequest } from './types'

const today = todayInKolkata()
const yesterday = format(addDays(parseISO(today), -1), 'yyyy-MM-dd')

const validRequest: CreateOrderRequest = {
  idempotencyKey: 'key-1',
  templeId: 'sabarimala',
  counterId: 'sab-pamba',
  devoteeName: 'Test Devotee',
  phone: '9000099999',
  collectionDate: today,
  lines: [
    { itemId: 'sab-aravana', quantity: 2 },
    { itemId: 'sab-appam', quantity: 1 },
  ],
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

describe('network behaviour', () => {
  it('uses 200 to 1000 ms and a 10% failure rate unless configured', async () => {
    vi.stubEnv('VITE_API_FAILURE_RATE', '')
    vi.resetModules()
    const fresh = await import('./mockApi')
    expect(fresh.apiConfig).toEqual({ failureRate: 0.1, minDelay: 200, maxDelay: 1000 })
  })

  it('reads the failure rate and ignores invalid values', () => {
    expect(parseFailureRate('0')).toBe(0)
    expect(parseFailureRate('0.5')).toBe(0.5)
    expect(parseFailureRate('1')).toBe(1)
    for (const invalid of [undefined, '', ' ', 'abc', '-0.1', '1.1', 'NaN']) {
      expect(parseFailureRate(invalid)).toBe(0.1)
    }
  })

  it('waits for the random delay before answering', async () => {
    vi.useFakeTimers()
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    Object.assign(apiConfig, { minDelay: 200, maxDelay: 1000 })
    const settled = vi.fn()
    const call = getTemples().then(settled)

    await vi.advanceTimersByTimeAsync(599)
    expect(settled).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(settled).toHaveBeenCalledOnce()
    await call
  })

  it('fails at the configured rate', async () => {
    apiConfig.failureRate = 1
    await expect(getTemples()).rejects.toThrow('could not be reached')
  })

  it('returns copies that cannot change the stored data', async () => {
    const [first] = await getTemples()
    if (first) first.name = 'Changed'
    const [again] = await getTemples()
    expect(again?.name).toBe('Sabarimala Sree Dharma Sastha Temple')
  })
})

describe('seed data', () => {
  it('has items, inactive items and counters for every temple', async () => {
    const temples = await getTemples()
    expect(temples.length).toBeGreaterThanOrEqual(2)

    for (const temple of temples) {
      const [items, counters] = await Promise.all([getItems(temple.id), getCounters(temple.id)])
      expect(items.length).toBeGreaterThanOrEqual(8)
      expect(items.length).toBeLessThanOrEqual(10)
      expect(items.some((item) => !item.active)).toBe(true)
      expect(counters.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('sells Aravana at 100 and Appam at 50 in the first temple', async () => {
    const items = await getItems('sabarimala')
    expect(items).toContainEqual(expect.objectContaining({ name: 'Aravana', price: 100, active: true }))
    expect(items).toContainEqual(expect.objectContaining({ name: 'Appam', price: 50, active: true }))
  })

  it('has 50 orders before, on and after today with every status', async () => {
    const { orders, total } = await getOrders({ pageSize: 100 })
    expect(total).toBe(50)
    expect(orders.some((order) => order.collectionDate < today)).toBe(true)
    expect(orders.some((order) => order.collectionDate === today && order.status === 'placed')).toBe(true)
    expect(orders.some((order) => order.collectionDate > today)).toBe(true)
    expect(new Set(orders.map((order) => order.status))).toEqual(
      new Set(['placed', 'collected', 'cancelled']),
    )
  })

  it('rejects an unknown temple', async () => {
    await expect(getItems('unknown')).rejects.toThrow('Temple not found')
    await expect(getCounters('unknown')).rejects.toThrow('Temple not found')
  })
})

describe('createOrder', () => {
  it('stores the names, prices and total from the catalogue', async () => {
    const order = await createOrder(validRequest)
    expect(order).toMatchObject({
      orderNumber: 'PRS-1051',
      counterName: 'Pamba Counter',
      status: 'placed',
      total: 250,
      lines: [
        { itemId: 'sab-aravana', name: 'Aravana', price: 100, quantity: 2 },
        { itemId: 'sab-appam', name: 'Appam', price: 50, quantity: 1 },
      ],
    })
    expect((await getOrders({ phone: '9000099999' })).orders).toEqual([order])
  })

  it('returns the same order when the idempotency key is repeated', async () => {
    const [first, second] = await Promise.all([createOrder(validRequest), createOrder(validRequest)])
    const third = await createOrder(validRequest)
    expect(second).toEqual(first)
    expect(third).toEqual(first)
    expect((await getOrders()).total).toBe(51)
  })

  it('can be retried with the same key after a failure', async () => {
    apiConfig.failureRate = 1
    await expect(createOrder(validRequest)).rejects.toThrow()
    apiConfig.failureRate = 0
    await expect(createOrder(validRequest)).resolves.toMatchObject({ total: 250 })
    expect((await getOrders()).total).toBe(51)
  })

  it.each<[string, Partial<CreateOrderRequest>, string]>([
    ['no lines', { lines: [] }, 'at least one item'],
    ['an unknown item', { lines: [{ itemId: 'nope', quantity: 1 }] }, 'not sold'],
    ['an item of another temple', { lines: [{ itemId: 'ett-modakam', quantity: 1 }] }, 'not sold'],
    ['an inactive item', { lines: [{ itemId: 'sab-kadala-payasam', quantity: 1 }] }, 'not available'],
    ['a zero quantity', { lines: [{ itemId: 'sab-appam', quantity: 0 }] }, 'whole number'],
    ['a negative quantity', { lines: [{ itemId: 'sab-appam', quantity: -1 }] }, 'whole number'],
    ['a fractional quantity', { lines: [{ itemId: 'sab-appam', quantity: 1.5 }] }, 'whole number'],
    ['a counter of another temple', { counterId: 'ett-east' }, 'does not belong'],
    ['a past date', { collectionDate: yesterday }, 'in the past'],
    ['an invalid date', { collectionDate: '2099-02-30' }, 'not a valid date'],
  ])('rejects %s', async (_case, change, message) => {
    await expect(createOrder({ ...validRequest, ...change })).rejects.toThrow(message)
    expect((await getOrders()).total).toBe(50)
  })
})

describe('getOrders', () => {
  it('combines the date, status and phone filters', async () => {
    const all = (await getOrders({ pageSize: 100 })).orders
    const target = all.find((order) => order.collectionDate === today && order.status === 'placed')
    const { orders } = await getOrders({
      collectionDate: today,
      status: 'placed',
      phone: target?.phone.slice(-5),
    })
    expect(orders).toEqual([target])
  })

  it('ignores spaces in the phone search and finds nothing for text', async () => {
    await createOrder(validRequest)
    expect((await getOrders({ phone: '90000 99999' })).total).toBe(1)
    expect((await getOrders({ phone: 'abc' })).total).toBe(0)
  })

  it('sorts by latest collection date', async () => {
    const dates = (await getOrders({ pageSize: 100 })).orders.map((order) => order.collectionDate)
    expect(dates).toEqual(dates.toSorted().toReversed())
  })

  it('splits orders into pages without overlap', async () => {
    const first = await getOrders({ page: 1, pageSize: 20 })
    const last = await getOrders({ page: 3, pageSize: 20 })
    expect(first).toMatchObject({ total: 50, page: 1, pageSize: 20, totalPages: 3 })
    expect(last.orders).toHaveLength(10)
    expect(first.orders.map((order) => order.id)).not.toContain(last.orders[0]?.id)
  })

  it('keeps the page in range', async () => {
    expect((await getOrders({ page: 99 })).page).toBe(5)
    expect((await getOrders({ page: -1 })).page).toBe(1)
    expect((await getOrders({ page: Number.NaN })).page).toBe(1)
    expect(await getOrders({ phone: '000000000000' })).toMatchObject({
      orders: [],
      total: 0,
      page: 1,
      totalPages: 1,
    })
  })
})

describe('cancelOrder', () => {
  it('cancels a placed order once', async () => {
    const { id } = await createOrder(validRequest)
    await expect(cancelOrder(id)).resolves.toMatchObject({ id, status: 'cancelled' })
    await expect(cancelOrder(id)).rejects.toThrow('already cancelled')
  })

  it('rejects collected and unknown orders', async () => {
    const [collected] = (await getOrders({ status: 'collected' })).orders
    await expect(cancelOrder(collected?.id ?? '')).rejects.toThrow('already collected')
    await expect(cancelOrder('unknown')).rejects.toThrow('Order not found')
  })
})
