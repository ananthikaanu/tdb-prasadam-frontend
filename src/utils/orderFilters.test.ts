import { describe, expect, it } from 'vitest'
import { readOrderFilters, writeOrderFilters } from './orderFilters'

const defaults = { date: '', status: '', phone: '', page: 1 }

describe('readOrderFilters', () => {
  it('reads every filter from the address', () => {
    const params = new URLSearchParams('date=2026-01-05&status=placed&phone=90000&page=3')
    expect(readOrderFilters(params)).toEqual({
      date: '2026-01-05',
      status: 'placed',
      phone: '90000',
      page: 3,
    })
  })

  it.each(['', 'status=lost', 'date=2026-02-30', 'date=today', 'page=0', 'page=-2', 'page=1.5', 'page=abc', 'page='])(
    'uses the defaults for "%s"',
    (search) => {
      expect(readOrderFilters(new URLSearchParams(search))).toEqual(defaults)
    },
  )

  it('keeps valid filters when another one is invalid', () => {
    expect(readOrderFilters(new URLSearchParams('status=placed&page=x'))).toEqual({
      ...defaults,
      status: 'placed',
    })
  })
})

describe('writeOrderFilters', () => {
  it('leaves out defaults', () => {
    expect(writeOrderFilters({ date: '', status: '', phone: ' ', page: 1 }).toString()).toBe('')
  })

  it('can be read back', () => {
    const filters = { date: '2026-01-05', status: 'cancelled', phone: '+91 90000', page: 2 } as const
    expect(readOrderFilters(writeOrderFilters(filters))).toEqual(filters)
  })
})
