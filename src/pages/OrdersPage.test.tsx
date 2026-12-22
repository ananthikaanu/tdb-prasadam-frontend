import { act, screen, waitFor, within } from '@testing-library/react'
import { useLocation, useNavigate } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { apiConfig, getOrders } from '../api/mockApi'
import type { OrdersQuery } from '../api/types'
import { renderWithProviders } from '../test/renderWithProviders'
import OrdersPage from './OrdersPage'

function History() {
  const { search } = useLocation()
  const navigate = useNavigate()
  return (
    <>
      <output aria-label="Address">{search}</output>
      <button onClick={() => navigate(-1)}>Back</button>
      <button onClick={() => navigate(1)}>Forward</button>
    </>
  )
}

function renderOrders(search = '') {
  return renderWithProviders(
    <>
      <OrdersPage />
      <History />
    </>,
    `/orders${search}`,
  )
}

const address = () => screen.getByRole('status', { name: 'Address' })
const statusFilter = () => screen.getByRole('combobox', { name: 'Status' })
const phoneFilter = () => screen.getByRole('textbox', { name: 'Phone number' })
const cards = () => screen.getAllByRole('article')
const cardStatuses = () =>
  cards().map((card) => within(card).getByText(/^(Placed|Collected|Cancelled)$/).textContent)

async function findOrder(query: OrdersQuery) {
  const [order] = (await getOrders(query)).orders
  if (!order) throw new Error('No matching order in the seed data')
  return order
}

async function advance(milliseconds: number) {
  await act(() => vi.advanceTimersByTimeAsync(milliseconds))
}

const pause = () => advance(300)

const SLOW_MS = 60_000

function setDelay(milliseconds: number) {
  Object.assign(apiConfig, { minDelay: milliseconds, maxDelay: milliseconds })
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('orders list', () => {
  it('shows the details of each order', async () => {
    const order = await findOrder({})
    renderOrders()
    expect(screen.getByText('Loading orders…')).toBeInTheDocument()

    const card = await screen.findByRole('article', { name: order.orderNumber })
    for (const text of [order.devoteeName, order.phone, order.counterName]) {
      expect(card).toHaveTextContent(text)
    }
    for (const line of order.lines) {
      expect(card).toHaveTextContent(`${line.name} × ${line.quantity}`)
    }
    expect(screen.getByText('Showing 1 to 10 of 50 orders')).toBeInTheDocument()
  })

  it('has no detectable accessibility violations', async () => {
    const { container } = renderOrders()
    await screen.findByText(/^Showing/)
    expect((await axe(container)).violations).toEqual([])
  })

  it('shows an error and loads after trying again', async () => {
    apiConfig.failureRate = 1
    const { user } = renderOrders()
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded')

    apiConfig.failureRate = 0
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Showing 1 to 10 of 50 orders')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByText(/^Showing/)).toHaveFocus())
  })

  it('keeps the error in place while a failed page is tried again', async () => {
    const { user } = renderOrders()
    await screen.findByText('Page 1 of 5')
    apiConfig.failureRate = 1
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByRole('alert')

    apiConfig.failureRate = 0
    setDelay(SLOW_MS)
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('button', { name: 'Trying again…' })).toHaveFocus()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()

    await advance(SLOW_MS)
    expect(await screen.findByText('Page 2 of 5')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('filters and pages', () => {
  it('filters by status and goes back to page 1', async () => {
    const { user } = renderOrders()
    await screen.findByText('Page 1 of 5')
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByText('Page 2 of 5')
    expect(address()).toHaveTextContent('?page=2')

    await user.selectOptions(statusFilter(), 'Collected')
    await waitFor(() => expect(new Set(cardStatuses())).toEqual(new Set(['Collected'])))
    expect(screen.getByText(/^Page 1 of/)).toBeInTheDocument()
    expect(address()).toHaveTextContent('?status=collected')
  })

  it('keeps the filters and page after a refresh', async () => {
    const { user, unmount } = renderOrders()
    await screen.findByText('Page 1 of 5')
    await user.selectOptions(statusFilter(), 'Placed')
    await screen.findByText(/^Page 1 of [234]$/)
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await screen.findByText(/^Page 2 of/)
    const saved = address().textContent
    const numbers = cards().map((card) => within(card).getByRole('heading').textContent)
    unmount()

    renderOrders(saved)
    await screen.findByText(/^Page 2 of/)
    expect(statusFilter()).toHaveValue('placed')
    expect(cards().map((card) => within(card).getByRole('heading').textContent)).toEqual(numbers)
  })

  it('restores the date and phone from the address', async () => {
    const order = await findOrder({ status: 'placed' })
    renderOrders(`?date=${order.collectionDate}&phone=${order.phone}`)
    expect(await screen.findByRole('article', { name: order.orderNumber })).toBeInTheDocument()
    expect(cards()).toHaveLength(1)
    expect(screen.getByLabelText('Collection date')).toHaveValue(order.collectionDate)
    await pause()
    expect(phoneFilter()).toHaveValue(order.phone)
  })

  it('filters by collection date', async () => {
    const { collectionDate } = await findOrder({ status: 'placed' })
    const { total } = await getOrders({ collectionDate })
    const { user } = renderOrders('?page=2')
    await screen.findByText('Page 2 of 5')
    await user.type(screen.getByLabelText('Collection date'), collectionDate)
    expect(
      await screen.findByText(new RegExp(`^Showing 1 to ${total} of ${total} orders?$`)),
    ).toBeInTheDocument()
    expect(address()).toHaveTextContent(`?date=${collectionDate}`)
  })

  it('searches by phone and shows when nothing matches', async () => {
    const order = await findOrder({ status: 'placed' })
    const { user } = renderOrders('?page=3')
    await screen.findByText('Page 3 of 5')
    await user.type(phoneFilter(), order.phone)
    await pause()
    expect(await screen.findByText('Showing 1 to 1 of 1 order')).toBeInTheDocument()
    expect(screen.getByRole('article', { name: order.orderNumber })).toBeInTheDocument()

    await user.type(phoneFilter(), '999')
    await pause()
    expect(await screen.findByText('No orders found')).toBeInTheDocument()
    expect(screen.getByText(/No orders match these filters/)).toBeInTheDocument()
  })

  it('ignores invalid values and keeps the page in range', async () => {
    const { user } = renderOrders('?status=lost&date=2026-02-30&page=99')
    await screen.findByText('Page 5 of 5')
    expect(statusFilter()).toHaveValue('')
    expect(screen.getByLabelText('Collection date')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(await screen.findByText('Page 4 of 5')).toBeInTheDocument()
  })

  it('keeps a phone number still being typed when the status changes', async () => {
    const { user } = renderOrders()
    await screen.findByText('Page 1 of 5')
    await user.type(phoneFilter(), '90000')
    await user.selectOptions(statusFilter(), 'Placed')
    await pause()
    expect(address()).toHaveTextContent('?status=placed&phone=90000')
    expect(phoneFilter()).toHaveValue('90000')
  })

  it('drops a phone number still being typed when filters are cleared', async () => {
    const { user } = renderOrders('?status=placed')
    await screen.findByText(/^Showing/)
    await user.type(phoneFilter(), '90000')
    await user.click(screen.getByRole('link', { name: 'Clear filters' }))
    await pause()
    expect(address()).toBeEmptyDOMElement()
    expect(phoneFilter()).toHaveValue('')
    expect(statusFilter()).toHaveValue('')
  })

  it('keeps the phone field in step with Back and Forward', async () => {
    const { user } = renderOrders('?phone=90000')
    await screen.findByText(/^Showing/)
    await user.click(screen.getByRole('link', { name: 'Clear filters' }))
    expect(phoneFilter()).toHaveValue('')

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(phoneFilter()).toHaveValue('90000')
    await user.click(screen.getByRole('button', { name: 'Forward' }))
    expect(phoneFilter()).toHaveValue('')
  })

  it('drops a phone number still being typed when going back', async () => {
    const { user } = renderOrders('?phone=90000')
    await screen.findByText(/^Showing/)
    await user.selectOptions(statusFilter(), 'Placed')
    await user.type(phoneFilter(), '123')
    await user.click(screen.getByRole('button', { name: 'Back' }))
    await pause()
    expect(address()).toHaveTextContent(/^\?phone=90000$/)
    expect(phoneFilter()).toHaveValue('90000')
  })
})

describe('cancelling an order', () => {
  async function openDialog() {
    const order = await findOrder({ status: 'placed' })
    const { user } = renderOrders('?status=placed')
    const card = await screen.findByRole('article', { name: order.orderNumber })
    await user.click(
      within(card).getByRole('button', { name: `Cancel order ${order.orderNumber}` }),
    )
    const dialog = screen.getByRole('alertdialog', { name: `Cancel order ${order.orderNumber}?` })
    return { user, order, card, dialog }
  }

  it('offers it only for placed orders', async () => {
    renderOrders('?status=collected')
    await screen.findByText(/^Showing/)
    expect(screen.queryByRole('button', { name: /^Cancel order/ })).not.toBeInTheDocument()
  })

  it('shows the order as cancelled after confirming', async () => {
    const { user, order, card, dialog } = await openDialog()
    await user.dblClick(within(dialog).getByRole('button', { name: 'Yes, cancel order' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(card).toBeInTheDocument()
    expect(within(card).getByText('Cancelled')).toBeInTheDocument()
    expect(within(card).queryByRole('button')).not.toBeInTheDocument()
    await waitFor(() =>
      expect(within(card).getByRole('heading', { name: order.orderNumber })).toHaveFocus(),
    )
  })

  it('changes nothing when the dialog is dismissed', async () => {
    const { user, order, card, dialog } = await openDialog()
    await user.click(within(dialog).getByRole('button', { name: 'Keep order' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(within(card).getByText('Placed')).toBeInTheDocument()
    await waitFor(() => expect(within(card).getByRole('button')).toHaveFocus())
    expect((await findOrder({ phone: order.phone })).status).toBe('placed')
  })

  it('keeps the dialog open after a failure and can be retried', async () => {
    const { user, card, dialog } = await openDialog()
    apiConfig.failureRate = 1
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel order' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('could not be reached')
    expect(within(card).getByText('Placed')).toBeInTheDocument()

    apiConfig.failureRate = 0
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel order' }))
    expect(await within(card).findByText('Cancelled')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('cannot be dismissed or sent twice while it is being cancelled', async () => {
    const { user, card, dialog } = await openDialog()
    setDelay(SLOW_MS)
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel order' }))
    await user.click(await within(dialog).findByRole('button', { name: 'Cancelling…' }))
    await user.keyboard('{Escape}')
    expect(dialog).toBeInTheDocument()

    await advance(SLOW_MS)
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    expect(within(card).getByText('Cancelled')).toBeInTheDocument()
  })

  it('stays open with its error when new results replace the order', async () => {
    const order = await findOrder({ status: 'placed' })
    const { user } = renderOrders()
    const card = await screen.findByRole('article', { name: order.orderNumber })
    setDelay(SLOW_MS)
    await user.selectOptions(statusFilter(), 'Collected')
    await user.click(
      within(card).getByRole('button', { name: `Cancel order ${order.orderNumber}` }),
    )
    await advance(SLOW_MS)
    setDelay(0)
    await waitFor(() => expect(card).not.toBeInTheDocument())
    const dialog = screen.getByRole('alertdialog', { name: `Cancel order ${order.orderNumber}?` })

    apiConfig.failureRate = 1
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel order' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('could not be reached')

    apiConfig.failureRate = 0
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel order' }))
    await waitFor(() => expect(dialog).not.toBeInTheDocument())
    await waitFor(() => expect(screen.getByText(/^Showing/)).toHaveFocus())
    expect((await findOrder({ phone: order.phone })).status).toBe('cancelled')
  })
})
