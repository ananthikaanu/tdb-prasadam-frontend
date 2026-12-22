import { fireEvent, screen, waitFor } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import * as mockApi from './api/mockApi'
import App from './App'
import { renderWithProviders } from './test/renderWithProviders'
import { todayInKolkata } from './utils/date'

const MAX_TABS = 30

async function tabTo(user: UserEvent, element: HTMLElement) {
  for (let presses = 0; presses < MAX_TABS && document.activeElement !== element; presses += 1) {
    await user.tab()
  }
  expect(element).toHaveFocus()
}

async function chooseOption(user: UserEvent, select: HTMLElement, value: string) {
  await tabTo(user, select)
  fireEvent.change(select, { target: { value } })
  expect(select).toHaveValue(value)
}

async function openCartWithAravana(user: UserEvent) {
  await chooseOption(user, await screen.findByRole('combobox', { name: 'Temple' }), 'sabarimala')
  await tabTo(user, await screen.findByRole('button', { name: 'Add to cart: Aravana' }))
  await user.keyboard('{Enter}')
  const cartLink = screen.getByRole('link', { name: 'View cart (1)' })
  while (document.activeElement !== cartLink && document.activeElement !== document.body) {
    await user.tab({ shift: true })
  }
  expect(cartLink).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(screen.getByRole('heading', { name: 'Your cart' })).toHaveFocus()
}

async function fillOrderForm(user: UserEvent) {
  await tabTo(user, await screen.findByRole('textbox', { name: 'Devotee’s name' }))
  await user.keyboard('Lakshmi Nair')
  await tabTo(user, screen.getByRole('textbox', { name: 'Phone number' }))
  await user.keyboard('9876543210')
  await screen.findByRole('option', { name: 'Pamba Counter' })
  const counter = screen.getByRole<HTMLSelectElement>('combobox', { name: 'Collection counter' })
  await chooseOption(user, counter, counter.options[1]?.value ?? '')
  await tabTo(user, screen.getByLabelText('Collection date'))
  await user.keyboard(todayInKolkata())
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ordering with the keyboard alone', () => {
  it('goes from choosing a temple to the confirmation', async () => {
    const { user, container } = renderWithProviders(<App />)
    await openCartWithAravana(user)
    expect(document.title).toBe('Your cart | TDB Prasadam')

    await tabTo(user, await screen.findByRole('button', { name: 'Place order' }))
    await user.keyboard('{Enter}')
    const errors = await screen.findAllByRole('alert')
    expect(errors.map((error) => error.textContent)).toEqual([
      'Enter the devotee’s name.',
      'Enter a 10-digit mobile number that starts with 6, 7, 8 or 9.',
      'Choose a collection counter.',
      'Choose a collection date.',
    ])
    expect(screen.getByRole('textbox', { name: 'Devotee’s name' })).toHaveFocus()
    expect((await axe(container)).violations).toEqual([])

    await fillOrderForm(user)
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    await tabTo(user, screen.getByRole('button', { name: 'Place order' }))
    await user.keyboard('{Enter}')

    expect(await screen.findByRole('heading', { name: 'Order placed' })).toHaveFocus()
    expect(document.title).toBe('Order placed | TDB Prasadam')
    expect((await axe(container)).violations).toEqual([])
  })

  it('announces a failed order and places it on a second press', async () => {
    vi.spyOn(mockApi, 'createOrder').mockRejectedValueOnce(new Error('Please try again.'))
    const { user } = renderWithProviders(<App />)
    await openCartWithAravana(user)
    await fillOrderForm(user)
    const submit = screen.getByRole('button', { name: 'Place order' })
    await tabTo(user, submit)
    await user.keyboard('{Enter}')

    expect(await screen.findByRole('alert')).toHaveTextContent('Your order was not placed.')
    expect(submit).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('heading', { name: 'Order placed' })).toHaveFocus()
  })

  it('retries a failed load', async () => {
    vi.spyOn(mockApi, 'getTemples').mockRejectedValueOnce(new Error('Failed'))
    const { user } = renderWithProviders(<App />)
    await tabTo(user, await screen.findByRole('button', { name: 'Try again' }))
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('combobox', { name: 'Temple' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Prasadam items' })).toHaveFocus()
  })
})
