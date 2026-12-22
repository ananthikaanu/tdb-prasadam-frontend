import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { apiConfig, resetMockData } from '../api/mockApi'
import { useCartStore } from '../store/cartStore'

beforeEach(() => {
  Object.assign(apiConfig, { failureRate: 0, minDelay: 0, maxDelay: 0 })
  resetMockData()
})

afterEach(() => {
  cleanup()
  useCartStore.setState(useCartStore.getInitialState(), true)
  localStorage.clear()
})
