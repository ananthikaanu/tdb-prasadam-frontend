import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ErrorMessage from './ErrorMessage'

describe('ErrorMessage', () => {
  it('shows the message and retries when asked', async () => {
    const onRetry = vi.fn()
    render(<ErrorMessage message="Could not load." onRetry={onRetry} isRetrying={false} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load.')

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('ignores more clicks while a retry is running', async () => {
    const onRetry = vi.fn()
    render(<ErrorMessage message="Could not load." onRetry={onRetry} isRetrying />)
    const button = screen.getByRole('button', { name: 'Trying again…' })
    expect(button).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(button)
    expect(onRetry).not.toHaveBeenCalled()
  })
})
