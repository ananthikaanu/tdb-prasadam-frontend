import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import App from '../App'
import * as mockApi from '../api/mockApi'
import { useCartStore } from '../store/cartStore'
import { createGate } from '../test/createGate'
import { renderWithProviders } from '../test/renderWithProviders'
import { todayInKolkata } from '../utils/date'

const { apiConfig, createOrder } = mockApi

function holdOrder() {
  const { open, opened } = createGate()
  const createOrderSpy = vi.spyOn(mockApi, 'createOrder').mockImplementation(async (request) => {
    await opened
    return createOrder(request)
  })
  return { createOrderSpy, releaseOrder: open }
}

const carts = {
  sabarimala: [
    { itemId: 'sab-aravana', quantity: 2 },
    { itemId: 'sab-appam', quantity: 1 },
  ],
  ettumanoor: [{ itemId: 'ett-modakam', quantity: 1 }],
}

async function renderFilledForm() {
  const view = renderWithProviders(<App />, '/cart/sabarimala')
  const { user } = view
  await user.type(await screen.findByRole('textbox', { name: 'Devotee’s name' }), 'Lakshmi Nair')
  await user.type(screen.getByRole('textbox', { name: 'Phone number' }), '98765 43210')
  await screen.findByRole('option', { name: 'Pamba Counter' })
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Collection counter' }),
    'Pamba Counter',
  )
  fireEvent.change(screen.getByLabelText('Collection date'), {
    target: { value: todayInKolkata() },
  })
  return view
}

function placeOrderButton() {
  return screen.getByRole('button', { name: 'Place order' })
}

async function countOrders() {
  return (await mockApi.getOrders({ phone: '9876543210' })).total
}

beforeEach(() => {
  useCartStore.setState({ carts })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('placing an order', () => {
  it('creates one order on a double click and shows its confirmation', async () => {
    const { createOrderSpy, releaseOrder } = holdOrder()
    const { user, container } = await renderFilledForm()
    await user.dblClick(placeOrderButton())
    await screen.findByRole('button', { name: 'Placing order…' })
    releaseOrder()

    const heading = await screen.findByRole('heading', { name: 'Order placed' })
    expect(heading).toHaveFocus()
    expect(screen.getByText('PRS-1051')).toBeInTheDocument()
    expect(screen.getByText('Pamba Counter')).toBeInTheDocument()
    expect(screen.getByText('₹250')).toBeInTheDocument()
    expect((await axe(container)).violations).toEqual([])

    expect(createOrderSpy).toHaveBeenCalledOnce()
    expect(await countOrders()).toBe(1)
    expect(useCartStore.getState().carts).toEqual({ ...carts, sabarimala: [] })
  })

  it('locks the cart and the form while the order is being placed', async () => {
    const { releaseOrder } = holdOrder()
    const { user } = await renderFilledForm()
    await user.click(placeOrderButton())

    const button = await screen.findByRole('button', { name: 'Placing order…' })
    expect(button).toHaveFocus()
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByRole('textbox', { name: 'Devotee’s name' })).toBeDisabled()
    expect(screen.getByRole('combobox', { name: 'Quantity: Aravana' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Remove: Aravana' })).toBeDisabled()

    await user.click(button)
    releaseOrder()
    await screen.findByRole('heading', { name: 'Order placed' })
    expect(await countOrders()).toBe(1)
  })

  it('stays locked when the devotee leaves the cart and comes back', async () => {
    const { releaseOrder } = holdOrder()
    const { user } = await renderFilledForm()
    await user.click(placeOrderButton())
    await screen.findByRole('button', { name: 'Placing order…' })
    await user.click(screen.getByRole('link', { name: 'Back to prasadam items' }))
    await user.click(await screen.findByRole('button', { name: 'Add to cart: Malar' }))
    expect(screen.getByText('Your order is being placed. Please wait.')).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'View cart (3)' }))
    expect(await screen.findByRole('button', { name: 'Placing order…' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Devotee’s name' })).toHaveValue('Lakshmi Nair')
    releaseOrder()

    await screen.findByRole('heading', { name: 'Order placed' })
    expect(await countOrders()).toBe(1)
  })

  it('keeps items added in another tab while the order was being placed', async () => {
    const { releaseOrder } = holdOrder()
    const { user } = await renderFilledForm()
    await user.click(placeOrderButton())
    await screen.findByRole('button', { name: 'Placing order…' })
    act(() => useCartStore.getState().addItem('sabarimala', 'sab-malar'))
    releaseOrder()

    await screen.findByRole('heading', { name: 'Order placed' })
    expect(screen.getByText('₹250')).toBeInTheDocument()
    expect(useCartStore.getState().carts.sabarimala).toEqual([{ itemId: 'sab-malar', quantity: 1 }])
  })

  it('tells a devotee who left the cart that the order was placed', async () => {
    const { releaseOrder } = holdOrder()
    const { user } = await renderFilledForm()
    await user.click(placeOrderButton())
    await screen.findByRole('button', { name: 'Placing order…' })
    await user.click(screen.getByRole('link', { name: 'Orders' }))
    releaseOrder()

    const link = await screen.findByRole('link', { name: 'View confirmation' })
    expect(screen.getByRole('heading', { name: 'Orders' })).toBeInTheDocument()
    expect(screen.getByText(/Order PRS-1051 was placed/)).toBeInTheDocument()

    await user.click(link)
    expect(screen.getByRole('heading', { name: 'Order placed' })).toHaveFocus()
    await user.click(screen.getByRole('link', { name: 'Orders' }))
    expect(screen.queryByRole('link', { name: 'View confirmation' })).not.toBeInTheDocument()
  })

  it('shows the failure and the same order to a devotee who left and came back', async () => {
    const { createOrderSpy, releaseOrder } = holdOrder()
    const { user } = await renderFilledForm()
    apiConfig.failureRate = 1
    await user.click(placeOrderButton())
    await screen.findByRole('button', { name: 'Placing order…' })
    await user.click(screen.getByRole('link', { name: 'Back to prasadam items' }))
    releaseOrder()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Add to cart: Malar' })).toHaveAttribute(
        'aria-disabled',
        'false',
      ),
    )
    apiConfig.failureRate = 0

    await user.click(screen.getByRole('link', { name: 'View cart (3)' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Your order was not placed.')
    await screen.findByRole('option', { name: 'Pamba Counter' })
    expect(screen.getByRole('combobox', { name: 'Collection counter' })).toHaveValue('sab-pamba')
    await user.click(placeOrderButton())
    await screen.findByRole('heading', { name: 'Order placed' })
    const [first, second] = createOrderSpy.mock.calls.map(([request]) => request)
    expect(second).toEqual(first)
  })

  it('keeps the cart and form after a failure and reuses the key on retry', async () => {
    const createOrderSpy = vi.spyOn(mockApi, 'createOrder')
    const { user } = await renderFilledForm()
    apiConfig.failureRate = 1
    await user.click(placeOrderButton())

    expect(await screen.findByRole('alert')).toHaveTextContent('Your order was not placed.')
    expect(placeOrderButton()).toHaveFocus()
    expect(useCartStore.getState().carts).toEqual(carts)
    expect(screen.getByRole('textbox', { name: 'Devotee’s name' })).toHaveValue('Lakshmi Nair')
    expect(screen.getByRole('textbox', { name: 'Phone number' })).toHaveValue('98765 43210')
    expect(screen.getByRole('combobox', { name: 'Collection counter' })).toHaveValue('sab-pamba')
    expect(screen.getByLabelText('Collection date')).toHaveValue(todayInKolkata())

    apiConfig.failureRate = 0
    await user.click(placeOrderButton())
    await screen.findByRole('heading', { name: 'Order placed' })
    const [first, second] = createOrderSpy.mock.calls.map(([request]) => request)
    expect(second).toEqual(first)
    expect(await countOrders()).toBe(1)
  })

  it('does not send an order with an item no longer on offer', async () => {
    useCartStore.setState({ carts: { sabarimala: [{ itemId: 'sab-kadala-payasam', quantity: 1 }] } })
    const createOrderSpy = vi.spyOn(mockApi, 'createOrder')
    const { user } = await renderFilledForm()
    await user.dblClick(placeOrderButton())
    expect(createOrderSpy).not.toHaveBeenCalled()
    expect(placeOrderButton()).toHaveAccessibleDescription(
      'Remove items that are no longer on offer to continue.',
    )
  })

  it('uses a new key when the order changes after a failure', async () => {
    const createOrderSpy = vi.spyOn(mockApi, 'createOrder')
    const { user } = await renderFilledForm()
    apiConfig.failureRate = 1
    await user.click(placeOrderButton())
    await screen.findByRole('alert')

    await user.selectOptions(screen.getByRole('combobox', { name: 'Quantity: Aravana' }), '3')
    await user.click(placeOrderButton())
    await waitFor(() => expect(createOrderSpy).toHaveBeenCalledTimes(2))
    const [first, second] = createOrderSpy.mock.calls.map(([request]) => request.idempotencyKey)
    expect(second).not.toBe(first)
  })
})

describe('OrderConfirmationPage', () => {
  it('shows a way back when there is no order', () => {
    renderWithProviders(<App />, '/order-confirmation')
    expect(screen.getByRole('heading', { name: 'No order to show' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to prasadam items' })).toBeInTheDocument()
  })
})
