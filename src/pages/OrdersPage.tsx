import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useOrders } from '../api/orderQueries'
import type { Order, OrdersPage as OrdersResult } from '../api/types'
import CancelOrderDialog from '../components/CancelOrderDialog'
import ErrorMessage from '../components/ErrorMessage'
import OrderCard from '../components/OrderCard'
import OrderFilterBar from '../components/OrderFilterBar'
import Pagination from '../components/Pagination'
import { focusAfterRetry } from '../utils/focus'
import {
  FILTER_NAVIGATION,
  readOrderFilters,
  writeOrderFilters,
  type OrderFilters,
} from '../utils/orderFilters'
import { usePageHeadingFocus } from '../utils/usePageHeadingFocus'

function describeResults({ orders, total, page, pageSize }: OrdersResult): string {
  if (total === 0) return 'No orders found'
  const first = (page - 1) * pageSize + 1
  return `Showing ${first} to ${first + orders.length - 1} of ${total} ${total === 1 ? 'order' : 'orders'}`
}

export default function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readOrderFilters(searchParams)
  const headingRef = usePageHeadingFocus()
  const resultsRef = useRef<HTMLOutputElement>(null)
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null)
  const { data, error, errorUpdateCount, isFetching, isPlaceholderData, refetch } = useOrders({
    collectionDate: filters.date || undefined,
    status: filters.status || undefined,
    phone: filters.phone || undefined,
    page: filters.page,
  })
  const hasFailed = error !== null || (errorUpdateCount > 0 && (!data || isPlaceholderData))
  const visible = hasFailed && isPlaceholderData ? undefined : data

  function changeFilters(next: OrderFilters, options?: { replace: boolean }) {
    setSearchParams(writeOrderFilters(next), { ...options, state: FILTER_NAVIGATION })
  }

  function changePage(page: number) {
    resultsRef.current?.focus()
    changeFilters({ ...filters, page })
  }

  async function retry() {
    const { isSuccess } = await refetch()
    if (isSuccess) focusAfterRetry(() => resultsRef.current?.focus())
  }

  function focusOrder({ id }: Order) {
    const target =
      document.getElementById(`cancel-order-${id}`) ??
      document.getElementById(`order-number-${id}`) ??
      resultsRef.current
    target?.focus()
  }

  let results = ''
  if (visible) results = isFetching ? 'Updating orders…' : describeResults(visible)
  else if (!hasFailed) results = 'Loading orders…'

  return (
    <>
      <title>Orders | TDB Prasadam</title>
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold">
        Orders
      </h1>
      <OrderFilterBar filters={filters} onChange={changeFilters} />
      <output ref={resultsRef} tabIndex={-1} className="mt-6 block min-h-6 text-stone-700">
        {results}
      </output>
      {hasFailed && (
        <div className="mt-2">
          <ErrorMessage
            message="The orders could not be loaded."
            onRetry={retry}
            isRetrying={isFetching}
          />
        </div>
      )}
      {visible && (
        <div aria-busy={isFetching} className={isPlaceholderData ? 'opacity-60' : undefined}>
          {visible.total === 0 ? (
            <p className="mt-2 rounded border border-stone-300 bg-white p-6 text-center">
              No orders match these filters. Change or clear them to see more.
            </p>
          ) : (
            <>
              <ul className="mt-2 grid gap-4">
                {visible.orders.map((order) => (
                  <li key={order.id}>
                    <OrderCard order={order} onCancel={setOrderToCancel} />
                  </li>
                ))}
              </ul>
              <Pagination
                page={visible.page}
                totalPages={visible.totalPages}
                isDisabled={isPlaceholderData}
                onChange={changePage}
              />
            </>
          )}
        </div>
      )}
      {orderToCancel && (
        <CancelOrderDialog
          order={orderToCancel}
          onClose={() => setOrderToCancel(null)}
          onFocusReturn={() => focusOrder(orderToCancel)}
        />
      )}
    </>
  )
}
