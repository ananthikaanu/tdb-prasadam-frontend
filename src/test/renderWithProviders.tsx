import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { MemoryRouter, type Location } from 'react-router-dom'
import { createQueryClient } from '../api/queryClient'

export function renderWithProviders(ui: ReactElement, route: string | Partial<Location> = '/') {
  return {
    user: userEvent.setup({ delay: null }),
    ...render(
      <QueryClientProvider client={createQueryClient()}>
        <MemoryRouter initialEntries={[route]} useTransitions={false}>
          {ui}
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  }
}
