import { describe, expect, it } from 'vitest'
import { formatRupees } from './currency'

describe('formatRupees', () => {
  it('shows whole rupees with the rupee sign', () => {
    expect(formatRupees(250)).toBe('₹250')
    expect(formatRupees(0)).toBe('₹0')
  })

  it('groups digits the Indian way', () => {
    expect(formatRupees(1234567)).toBe('₹12,34,567')
  })
})
