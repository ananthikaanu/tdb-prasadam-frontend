import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { orderSchema } from './orderSchema'

const validOrder = {
  devoteeName: 'Lakshmi Nair',
  phone: '9876543210',
  counterId: 'sab-pamba',
  collectionDate: '2026-06-15',
}

describe('orderSchema', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-14T18:30:00Z') })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('trims the name', () => {
    expect(orderSchema.parse({ ...validOrder, devoteeName: '  Lakshmi Nair ' }).devoteeName).toBe(
      'Lakshmi Nair',
    )
    expect(orderSchema.safeParse({ ...validOrder, devoteeName: '   ' }).success).toBe(false)
  })

  it.each(['9876543210', '98765 43210', '98765-43210', '+91 98765 43210', '+919876543210'])(
    'accepts the phone number %s',
    (phone) => {
      expect(orderSchema.parse({ ...validOrder, phone }).phone).toBe('9876543210')
    },
  )

  it.each(['', '5876543210', '987654321', '98765432101', '98765abcde', '+1 98765 43210'])(
    'rejects the phone number "%s"',
    (phone) => {
      expect(orderSchema.safeParse({ ...validOrder, phone }).success).toBe(false)
    },
  )

  it('accepts today in Kolkata and rejects yesterday', () => {
    expect(orderSchema.safeParse(validOrder).success).toBe(true)
    expect(orderSchema.safeParse({ ...validOrder, collectionDate: '2026-06-14' }).success).toBe(false)
  })

  it('checks the date again after midnight in Kolkata', () => {
    vi.setSystemTime(new Date('2026-06-15T18:30:00Z'))
    expect(orderSchema.safeParse(validOrder).success).toBe(false)
  })

  it.each(['', '2026-02-30'])('asks for a date when given "%s"', (collectionDate) => {
    const result = orderSchema.safeParse({ ...validOrder, collectionDate })
    expect(result.error?.issues.map((issue) => issue.message)).toEqual(['Choose a collection date.'])
  })
})
