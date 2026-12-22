import { describe, expect, it } from 'vitest'
import { formatDate, todayInKolkata } from './date'

describe('todayInKolkata', () => {
  it('formats the date as yyyy-MM-dd', () => {
    expect(todayInKolkata(new Date('2026-01-05T06:00:00Z'))).toBe('2026-01-05')
  })

  it('changes day at midnight in Kolkata, not at midnight UTC', () => {
    expect(todayInKolkata(new Date('2026-12-31T18:29:59Z'))).toBe('2026-12-31')
    expect(todayInKolkata(new Date('2026-12-31T18:30:00Z'))).toBe('2027-01-01')
  })
})

describe('formatDate', () => {
  it('shows the weekday, day, month and year', () => {
    expect(formatDate('2026-01-05')).toBe('Mon, 5 Jan 2026')
  })
})
