import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { apiConfig, resetMockData } from '../api/mockApi'
import { useCartStore } from '../store/cartStore'

configure({ asyncUtilTimeout: 5000 })

beforeEach(() => {
  Object.assign(apiConfig, { failureRate: 0, minDelay: 0, maxDelay: 0 })
  resetMockData()
})

afterEach(() => {
  cleanup()
  useCartStore.setState(useCartStore.getInitialState(), true)
  localStorage.clear()
})
