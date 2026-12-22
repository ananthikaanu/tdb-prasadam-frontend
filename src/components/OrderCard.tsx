import type { Order, OrderStatus } from '../api/types'
import { formatRupees } from '../utils/currency'
import { formatDate } from '../utils/date'
import { orderStatusLabels } from '../utils/orderStatus'

interface OrderCardProps {
  order: Order
  onCancel: (order: Order) => void
}

const statusClasses: Record<OrderStatus, string> = {
  placed: 'bg-amber-100 text-amber-900',
  collected: 'bg-green-100 text-green-900',
  cancelled: 'bg-red-100 text-red-900',
}

export default function OrderCard({ order, onCancel }: OrderCardProps) {
  return (
    <article
      aria-labelledby={`order-number-${order.id}`}
      className="rounded-lg border border-stone-300 bg-white p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id={`order-number-${order.id}`}
          tabIndex={-1}
          aria-describedby={`order-status-${order.id}`}
          className="text-lg font-bold"
        >
          {order.orderNumber}
        </h2>
        <p
          id={`order-status-${order.id}`}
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
      {order.status === 'placed' && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            id={`cancel-order-${order.id}`}
            aria-label={`Cancel order ${order.orderNumber}`}
            onClick={() => onCancel(order)}
            className="min-h-11 rounded border border-red-800 px-4 font-medium text-red-800 hover:bg-red-50"
          >
            Cancel order
          </button>
        </div>
      )}
    </article>
  )
}
