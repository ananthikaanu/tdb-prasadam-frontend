import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import App from '../App'
import * as mockApi from '../api/mockApi'
import { useCartStore } from '../store/cartStore'
import { renderWithProviders } from '../test/renderWithProviders'
import { todayInKolkata } from '../utils/date'

function fillCart(...lines: [itemId: string, quantity: number][]) {
  useCartStore.setState({
    carts: { sabarimala: lines.map(([itemId, quantity]) => ({ itemId, quantity })) },
  })
}

function renderCart() {
  return renderWithProviders(<App />, '/cart/sabarimala')
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('CartPage', () => {
  it('shows ₹250 for 2 Aravana and 1 Appam added from the items list', async () => {
    const { user } = renderWithProviders(<App />, '/?temple=sabarimala')
    const addAravana = await screen.findByRole('button', { name: 'Add to cart: Aravana' })
    await user.click(addAravana)
    await user.click(addAravana)
    expect(screen.getByText('Aravana added. 2 in cart.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Add to cart: Appam' }))

    await user.click(screen.getByRole('link', { name: 'View cart (3)' }))
    const list = await screen.findByRole('list', { name: 'Cart items' })
    const [aravana, appam] = within(list).getAllByRole('listitem')
    expect(aravana).toHaveTextContent('₹100 each')
    expect(aravana).toHaveTextContent('₹200')
    expect(appam).toHaveTextContent('₹50 each')
    expect(screen.getByText('Total: ₹250')).toBeInTheDocument()
  })

  it('keeps the cart after a page refresh', async () => {
    fillCart(['sab-aravana', 2], ['sab-appam', 1])
    const saved = localStorage.getItem('prasadam-cart') ?? ''
    useCartStore.setState({ carts: {} })
    localStorage.setItem('prasadam-cart', saved)
    await useCartStore.persist.rehydrate()

    renderCart()
    expect(await screen.findByText('Total: ₹250')).toBeInTheDocument()
  })

  it('changes a quantity and removes items', async () => {
    fillCart(['sab-aravana', 2], ['sab-appam', 1])
    const { user } = renderCart()
    await user.selectOptions(
      await screen.findByRole('combobox', { name: 'Quantity: Aravana' }),
      '3',
    )
    expect(screen.getByText('Total: ₹350')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove: Aravana' }))
    expect(screen.getByText('Total: ₹50')).toBeInTheDocument()
    expect(screen.getByText('Aravana removed from the cart.')).toHaveFocus()

    await user.click(screen.getByRole('button', { name: 'Remove: Appam' }))
    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
  })

  it('leaves an item no longer on offer out of the total until it is removed', async () => {
    fillCart(['sab-aravana', 1], ['sab-kadala-payasam', 2])
    const { user } = renderCart()
    expect(await screen.findByText(/No longer on offer/)).toBeInTheDocument()
    expect(screen.getByText('Total: ₹100')).toBeInTheDocument()
    const submit = screen.getByRole('button', { name: 'Check details' })
    expect(submit).toHaveAttribute('aria-disabled', 'true')
    expect(submit).toHaveAccessibleDescription(
      'Remove items that are no longer on offer to continue.',
    )

    await user.click(screen.getByRole('button', { name: 'Remove: Kadala Payasam' }))
    expect(submit).toHaveAttribute('aria-disabled', 'false')
    expect(submit).not.toHaveAccessibleDescription()
  })

  it('shows an unknown temple', async () => {
    renderWithProviders(<App />, '/cart/unknown')
    expect(await screen.findByText('This temple was not found.')).toBeInTheDocument()
  })

  it('loads the temple after a failure and a retry', async () => {
    fillCart(['sab-aravana', 1])
    vi.spyOn(mockApi, 'getTemples').mockRejectedValueOnce(new Error('Failed'))
    const { user } = renderCart()
    expect(await screen.findByRole('alert')).toHaveTextContent('The temple could not be loaded.')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Total: ₹100')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your cart' })).toHaveFocus()
  })

  it('loads the cart items after a failure and a retry', async () => {
    fillCart(['sab-aravana', 1])
    vi.spyOn(mockApi, 'getItems').mockRejectedValueOnce(new Error('Failed'))
    const { user } = renderCart()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your cart items could not be loaded.',
    )
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Total: ₹100')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your cart' })).toHaveFocus()
  })

  it('shows a message for each invalid field and moves to the first one', async () => {
    fillCart(['sab-aravana', 1])
    const { user, container } = renderCart()
    await user.click(await screen.findByRole('button', { name: 'Check details' }))

    const name = await screen.findByRole('textbox', { name: 'Devotee’s name' })
    const invalidFields: [HTMLElement, string][] = [
      [name, 'Enter the devotee’s name.'],
      [
        screen.getByRole('textbox', { name: 'Phone number' }),
        'Enter a 10-digit mobile number that starts with 6, 7, 8 or 9.',
      ],
      [
        screen.getByRole('combobox', { name: 'Collection counter' }),
        'Choose a collection counter.',
      ],
      [screen.getByLabelText('Collection date'), 'Choose a collection date.'],
    ]
    for (const [field, message] of invalidFields) {
      expect(field).toBeInvalid()
      expect(field).toHaveAccessibleDescription(message)
    }
    expect(name).toHaveFocus()
    expect((await axe(container)).violations).toEqual([])
  })

  it('rejects a past collection date and accepts today', async () => {
    fillCart(['sab-aravana', 1])
    const { user } = renderCart()
    await user.type(await screen.findByRole('textbox', { name: 'Devotee’s name' }), 'Lakshmi Nair')
    await user.type(screen.getByRole('textbox', { name: 'Phone number' }), '+91 98765 43210')
    await screen.findByRole('option', { name: 'Pamba Counter' })
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Collection counter' }),
      'Pamba Counter',
    )
    const date = screen.getByLabelText('Collection date')
    fireEvent.change(date, { target: { value: '2020-01-01' } })
    await user.click(screen.getByRole('button', { name: 'Check details' }))
    expect(await screen.findByText('The collection date can’t be in the past.')).toBeInTheDocument()
    expect(screen.queryByText('Your details are valid.')).not.toBeInTheDocument()

    fireEvent.change(date, { target: { value: todayInKolkata() } })
    await user.click(screen.getByRole('button', { name: 'Check details' }))
    expect(await screen.findByText('Your details are valid.')).toBeInTheDocument()
    expect(date).toBeValid()
  })

  it('withdraws the valid message when the date has passed by the next check', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-15T06:00:00Z') })
    fillCart(['sab-aravana', 1])
    const { user } = renderCart()
    await user.type(await screen.findByRole('textbox', { name: 'Devotee’s name' }), 'Lakshmi Nair')
    await user.type(screen.getByRole('textbox', { name: 'Phone number' }), '9876543210')
    await screen.findByRole('option', { name: 'Pamba Counter' })
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Collection counter' }),
      'Pamba Counter',
    )
    fireEvent.change(screen.getByLabelText('Collection date'), { target: { value: '2026-06-15' } })
    const submit = screen.getByRole('button', { name: 'Check details' })
    await user.click(submit)
    expect(await screen.findByText('Your details are valid.')).toBeInTheDocument()

    vi.setSystemTime(new Date('2026-06-16T06:00:00Z'))
    await user.click(submit)
    expect(await screen.findByText('The collection date can’t be in the past.')).toBeInTheDocument()
    expect(screen.queryByText('Your details are valid.')).not.toBeInTheDocument()
  })

  it('loads the counters after a failure and a retry', async () => {
    fillCart(['sab-aravana', 1])
    vi.spyOn(mockApi, 'getCounters').mockRejectedValueOnce(new Error('Failed'))
    const { user } = renderCart()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The collection counters could not be loaded.',
    )
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('option', { name: 'Pamba Counter' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Collection counter' })).toHaveFocus()
  })
})
