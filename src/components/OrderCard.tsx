import { useId, useRef } from 'react'
import type { Order, OrderStatus } from '../api/types'
import { formatRupees } from '../utils/currency'
import { formatDate } from '../utils/date'
import { orderStatusLabels } from '../utils/orderStatus'
import CancelOrderDialog from './CancelOrderDialog'

const statusClasses: Record<OrderStatus, string> = {
  placed: 'bg-amber-100 text-amber-900',
  collected: 'bg-green-100 text-green-900',
  cancelled: 'bg-red-100 text-red-900',
}

export default function OrderCard({ order }: { order: Order }) {
  const id = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)

  return (
    <article
      aria-labelledby={`${id}-number`}
      className="rounded-lg border border-stone-300 bg-white p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          ref={headingRef}
          id={`${id}-number`}
          tabIndex={-1}
          aria-describedby={`${id}-status`}
          className="text-lg font-bold"
        >
          {order.orderNumber}
        </h2>
        <p
          id={`${id}-status`}
          className={`rounded-full px-3 py-1 text-sm font-medium ${statusClasses[order.status]}`}
        >
          {orderStatusLabels[order.status]}
        </p>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 wrap-anywhere md:grid-cols-4">
        <div>
          <dt className="text-sm text-stone-600">Collection date</dt>
          <dd>{formatDate(order.collectionDate)}</dd>
        </div>
        <div>
          <dt className="text-sm text-stone-600">Counter</dt>
          <dd>{order.counterName}</dd>
        </div>
        <div>
          <dt className="text-sm text-stone-600">Devotee</dt>
          <dd>{order.devoteeName}</dd>
        </div>
        <div>
          <dt className="text-sm text-stone-600">Phone</dt>
          <dd>{order.phone}</dd>
        </div>
        <div className="md:col-span-3">
          <dt className="text-sm text-stone-600">Items</dt>
          {order.lines.map((line) => (
            <dd key={line.itemId}>
              {line.name} × {line.quantity}
            </dd>
          ))}
        </div>
        <div>
          <dt className="text-sm text-stone-600">Total</dt>
          <dd className="font-bold">{formatRupees(order.total)}</dd>
        </div>
      </dl>
      <div className="mt-3 flex justify-end empty:hidden">
        <CancelOrderDialog order={order} onCancelledClose={() => headingRef.current?.focus()} />
      </div>
    </article>
  )
}
