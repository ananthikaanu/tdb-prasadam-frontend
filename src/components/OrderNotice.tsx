import { Link, useLocation } from 'react-router-dom'
import { useUnseenOrders } from '../api/placeOrder'

export default function OrderNotice() {
  const { pathname } = useLocation()
  const orders = useUnseenOrders().filter(
    ({ templeId }) => ![`/cart/${templeId}`, '/order-confirmation'].includes(pathname),
  )

  return (
    <div aria-live="polite">
      {orders.map((order) => (
        <p key={order.id} className="mb-4 rounded border border-green-300 bg-green-50 p-4">
          Order {order.orderNumber} was placed.{' '}
          <Link
            to="/order-confirmation"
            state={order}
            className="font-medium text-green-900 underline"
          >
            View confirmation
          </Link>
        </p>
      ))}
    </div>
  )
}
