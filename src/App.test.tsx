import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import App from './App'
import { renderWithProviders } from './test/renderWithProviders'

describe('App', () => {
  it('moves between items and orders', async () => {
    const { user } = renderWithProviders(<App />)
    expect(screen.getByRole('heading', { name: 'Prasadam items' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Orders' }))
    expect(screen.getByRole('heading', { name: 'Orders' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page')
  })

  it('shows a way back from an unknown address', async () => {
    const { user } = renderWithProviders(<App />, '/unknown')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Go to prasadam items' }))
    expect(screen.getByRole('heading', { name: 'Prasadam items' })).toBeInTheDocument()
  })

  it('has no detectable accessibility violations', async () => {
    const { container } = renderWithProviders(<App />)
    expect((await axe(container)).violations).toEqual([])
  })
})
