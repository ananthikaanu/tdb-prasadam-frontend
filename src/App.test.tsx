import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { createQueryClient } from './api/queryClient'
import App from './App'
import { renderWithProviders } from './test/renderWithProviders'

function openInBrowser() {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <BrowserRouter useTransitions={false}>
        <App />
      </BrowserRouter>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('App', () => {
  it('moves between items and orders', async () => {
    const { user } = renderWithProviders(<App />)
    expect(screen.getByRole('heading', { name: 'Prasadam items' })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Orders' }))
    expect(screen.getByRole('heading', { name: 'Orders' })).toHaveFocus()
    expect(document.title).toBe('Orders | TDB Prasadam')
    expect(screen.getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page')
  })

  it('leaves focus alone on the first page and names each page in the title', async () => {
    const { user } = renderWithProviders(<App />, '/unknown')
    expect(document.body).toHaveFocus()
    expect(document.title).toBe('Page not found | TDB Prasadam')

    await user.click(screen.getByRole('link', { name: 'Go to prasadam items' }))
    expect(screen.getByRole('heading', { name: 'Prasadam items' })).toHaveFocus()
    expect(document.title).toBe('Prasadam items | TDB Prasadam')
  })

  it('focuses the heading after going back but not after a refresh', async () => {
    window.history.replaceState(null, '', '/?temple=sabarimala')
    const user = userEvent.setup()
    const { unmount } = openInBrowser()
    await user.click(await screen.findByRole('link', { name: 'View cart (0)' }))
    expect(screen.getByRole('heading', { name: 'Your cart' })).toHaveFocus()

    unmount()
    openInBrowser()
    expect(screen.getByRole('heading', { name: 'Your cart' })).toBeInTheDocument()
    expect(document.body).toHaveFocus()

    window.history.back()
    expect(await screen.findByRole('heading', { name: 'Prasadam items' })).toHaveFocus()
    expect(document.title).toBe('Prasadam items | TDB Prasadam')
  })

  it('keeps focus on the temple list when another temple is chosen', async () => {
    const { user } = renderWithProviders(<App />)
    const temples = await screen.findByRole('combobox', { name: 'Temple' })
    await user.selectOptions(temples, 'sabarimala')
    expect(await screen.findByRole('link', { name: 'View cart (0)' })).toBeInTheDocument()
    expect(temples).toHaveFocus()
  })

  it('skips to the main content without changing the page', async () => {
    const order = {
      orderNumber: 'PRS-1051',
      templeId: 'ettumanoor',
      templeName: 'Ettumanoor Mahadeva Temple',
      counterName: 'East Gate Counter',
      total: 60,
    }
    const { user } = renderWithProviders(<App />, {
      pathname: '/order-confirmation',
      state: order,
    })
    await user.tab()
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('main')).toHaveFocus()
    expect(screen.getByText('PRS-1051')).toBeInTheDocument()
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
