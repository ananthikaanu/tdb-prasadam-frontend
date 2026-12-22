import { addDays, format, parseISO } from 'date-fns'
import type { Counter, Order, OrderLine, OrderStatus, PrasadamItem, Temple } from './types'

export interface MockData {
  temples: Temple[]
  items: PrasadamItem[]
  counters: Counter[]
  orders: Order[]
}

const ORDER_COUNT = 50

const temples: Temple[] = [
  { id: 'sabarimala', name: 'Sabarimala Sree Dharma Sastha Temple', location: 'Pathanamthitta' },
  { id: 'ettumanoor', name: 'Ettumanoor Mahadeva Temple', location: 'Kottayam' },
]

const items: PrasadamItem[] = [
  { id: 'sab-aravana', templeId: 'sabarimala', name: 'Aravana', price: 100, active: true },
  { id: 'sab-appam', templeId: 'sabarimala', name: 'Appam', price: 50, active: true },
  { id: 'sab-ghee', templeId: 'sabarimala', name: 'Abhishekam Ghee', price: 110, active: true },
  { id: 'sab-vibhuthi', templeId: 'sabarimala', name: 'Vibhuthi', price: 30, active: true },
  { id: 'sab-panchamritham', templeId: 'sabarimala', name: 'Panchamritham', price: 125, active: true },
  { id: 'sab-ela-ada', templeId: 'sabarimala', name: 'Ela Ada', price: 40, active: true },
  { id: 'sab-malar', templeId: 'sabarimala', name: 'Malar', price: 20, active: true },
  { id: 'sab-ney-payasam', templeId: 'sabarimala', name: 'Ney Payasam', price: 80, active: true },
  { id: 'sab-kadala-payasam', templeId: 'sabarimala', name: 'Kadala Payasam', price: 90, active: false },
  { id: 'ett-palpayasam', templeId: 'ettumanoor', name: 'Palpayasam', price: 120, active: true },
  { id: 'ett-ada-pradhaman', templeId: 'ettumanoor', name: 'Ada Pradhaman', price: 140, active: true },
  { id: 'ett-unniyappam', templeId: 'ettumanoor', name: 'Unniyappam', price: 45, active: true },
  { id: 'ett-modakam', templeId: 'ettumanoor', name: 'Modakam', price: 60, active: true },
  { id: 'ett-trimadhuram', templeId: 'ettumanoor', name: 'Trimadhuram', price: 50, active: true },
  { id: 'ett-vada-mala', templeId: 'ettumanoor', name: 'Vada Mala', price: 75, active: true },
  { id: 'ett-kadali-pazham', templeId: 'ettumanoor', name: 'Kadali Pazham', price: 25, active: true },
  { id: 'ett-ellu-payasam', templeId: 'ettumanoor', name: 'Ellu Payasam', price: 110, active: false },
]

const counters: Counter[] = [
  { id: 'sab-sannidhanam', templeId: 'sabarimala', name: 'Sannidhanam Counter' },
  { id: 'sab-pamba', templeId: 'sabarimala', name: 'Pamba Counter' },
  { id: 'sab-nilakkal', templeId: 'sabarimala', name: 'Nilakkal Counter' },
  { id: 'ett-east', templeId: 'ettumanoor', name: 'East Gate Counter' },
  { id: 'ett-west', templeId: 'ettumanoor', name: 'West Gate Counter' },
]

const devoteeNames = [
  'Lakshmi Nair',
  'Arjun Menon',
  'Meera Pillai',
  'Suresh Kumar',
  'Devika Varma',
  'Rahul Krishnan',
  'Parvathy Iyer',
  'Vishnu Prasad',
  'Anjali Das',
  'Gopal Kurup',
  'Sreeja Mohan',
]

function pick<T>(list: readonly T[], index: number): T {
  const value = list[index % list.length]
  if (value === undefined) {
    throw new Error('Cannot pick from an empty list')
  }
  return value
}

function seedStatus(index: number, collectionDate: string, today: string): OrderStatus {
  if (index % 6 === 0) return 'cancelled'
  if (collectionDate > today) return 'placed'
  if (collectionDate === today) return index % 2 === 0 ? 'collected' : 'placed'
  return index % 7 === 0 ? 'placed' : 'collected'
}

function seedOrder(index: number, today: string): Order {
  const temple = pick(temples, index)
  const counter = pick(
    counters.filter((entry) => entry.templeId === temple.id),
    Math.floor(index / 2),
  )
  const templeItems = items.filter((item) => item.templeId === temple.id && item.active)
  const lines: OrderLine[] = Array.from({ length: 1 + (index % 3) }, (_, lineIndex) => {
    const item = pick(templeItems, Math.floor(index / 2) + lineIndex)
    return {
      itemId: item.id,
      name: item.name,
      price: item.price,
      quantity: 1 + ((index + lineIndex) % 4),
    }
  })
  const createdOn = addDays(parseISO(today), Math.floor(index / 5) - 10)
  const collectionDate = format(addDays(createdOn, 1 + ((index * 3) % 8)), 'yyyy-MM-dd')
  const createdTime = `10:${String(index % 60).padStart(2, '0')}:00+05:30`

  return {
    id: `order-${index + 1}`,
    orderNumber: `PRS-${1001 + index}`,
    templeId: temple.id,
    templeName: temple.name,
    counterId: counter.id,
    counterName: counter.name,
    devoteeName: pick(devoteeNames, index),
    phone: `90000${String(10000 + index * 1379).slice(-5)}`,
    collectionDate,
    lines,
    total: lines.reduce((sum, line) => sum + line.price * line.quantity, 0),
    status: seedStatus(index, collectionDate, today),
    createdAt: new Date(`${format(createdOn, 'yyyy-MM-dd')}T${createdTime}`).toISOString(),
  }
}

export function createSeedData(today: string): MockData {
  return structuredClone({
    temples,
    items,
    counters,
    orders: Array.from({ length: ORDER_COUNT }, (_, index) => seedOrder(index, today)),
  })
}
