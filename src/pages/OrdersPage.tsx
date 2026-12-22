import { useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useOrders } from '../api/orderQueries'
import type { OrdersPage as OrdersResult } from '../api/types'
import OrderCard from '../components/OrderCard'
import OrderFilterBar from '../components/OrderFilterBar'
import Pagination from '../components/Pagination'
import {
  FILTER_NAVIGATION,
  readOrderFilters,
  writeOrderFilters,
  type OrderFilters,
} from '../utils/orderFilters'

function describeResults({ orders, total, page, pageSize }: OrdersResult): string {
  if (total === 0) return 'No orders found'
  const first = (page - 1) * pageSize + 1
  return `Showing ${first} to ${first + orders.length - 1} of ${total} ${total === 1 ? 'order' : 'orders'}`
}

export default function OrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = readOrderFilters(searchParams)
  const resultsRef = useRef<HTMLOutputElement>(null)
  const { data, error, isPending, isFetching, isPlaceholderData, refetch } = useOrders({
    collectionDate: filters.date || undefined,
    status: filters.status || undefined,
    phone: filters.phone || undefined,
    page: filters.page,
  })

  function changeFilters(next: OrderFilters, options?: { replace: boolean }) {
    setSearchParams(writeOrderFilters(next), { ...options, state: FILTER_NAVIGATION })
  }

  function changePage(page: number) {
    resultsRef.current?.focus()
    changeFilters({ ...filters, page })
  }

  function retry() {
    resultsRef.current?.focus()
    void refetch()
  }

  let results = ''
  if (isPending) results = 'Loading orders…'
  else if (isFetching) results = 'Updating orders…'
  else if (data) results = describeResults(data)

  return (
    <>
      <h1 className="text-2xl font-bold">Orders</h1>
      <OrderFilterBar filters={filters} onChange={changeFilters} />
      <output ref={resultsRef} tabIndex={-1} className="mt-6 block min-h-6 text-stone-700">
        {results}
      </output>
      {error && (
        <div role="alert" className="mt-2 rounded border border-red-800 bg-red-50 p-4 text-red-900">
          <p>{error.message}</p>
          <button
            type="button"
            className="mt-3 min-h-11 rounded bg-red-800 px-4 font-medium text-white hover:bg-red-900"
            onClick={retry}
          >
            Try again
          </button>
        </div>
      )}
      {data && (
        <div aria-busy={isFetching} className={isPlaceholderData ? 'opacity-60' : undefined}>
          {data.total === 0 ? (
            <p className="mt-2 rounded border border-stone-300 bg-white p-6 text-center">
              No orders match these filters. Change or clear them to see more.
            </p>
          ) : (
            <>
              <ul className="mt-2 grid gap-4">
                {data.orders.map((order) => (
                  <li key={order.id}>
                    <OrderCard order={order} />
                  </li>
                ))}
              </ul>
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                isDisabled={isPlaceholderData}
                onChange={changePage}
              />
            </>
          )}
        </div>
      )}
    </>
  )
}
