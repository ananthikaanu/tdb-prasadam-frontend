import { useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useIsPlacingOrder, useLastAttempt } from '../api/placeOrder'
import { useItems } from '../api/queries'
import { MAX_QUANTITY, useCart, useCartStore } from '../store/cartStore'
import { formatRupees } from '../utils/currency'
import ErrorMessage from './ErrorMessage'
import LoadingMessage from './LoadingMessage'
import OrderForm from './OrderForm'

const quantityOptions = Array.from({ length: MAX_QUANTITY }, (_, index) => index + 1)

interface CartProps {
  templeId: string
  onRetrySuccess: () => void
}

export default function Cart({ templeId, onRetrySuccess }: CartProps) {
  const cart = useCart(templeId)
  const isPlacingOrder = useIsPlacingOrder(templeId)
  const placedOrder = useLastAttempt(templeId)?.data
  const setQuantity = useCartStore((state) => state.setQuantity)
  const removeItem = useCartStore((state) => state.removeItem)
  const { data: items, errorUpdateCount, isFetching, refetch } = useItems(templeId)
  const [removedMessage, setRemovedMessage] = useState('')
  const removedMessageRef = useRef<HTMLParagraphElement>(null)

  const lines = cart.map(({ itemId, quantity }) => {
    const item = items?.find((entry) => entry.id === itemId)
    return {
      itemId,
      quantity,
      name: item?.name ?? 'Unknown item',
      price: item?.price ?? 0,
      isAvailable: item?.active ?? false,
    }
  })
  const total = lines.reduce(
    (sum, line) => (line.isAvailable ? sum + line.price * line.quantity : sum),
    0,
  )
  const canOrder = lines.every((line) => line.isAvailable)

  async function retry() {
    const { isSuccess } = await refetch()
    if (isSuccess) onRetrySuccess()
  }

  function removeLine(itemId: string, name: string) {
    removeItem(templeId, itemId)
    setRemovedMessage(`${name} removed from the cart.`)
    removedMessageRef.current?.focus()
  }

  if (placedOrder) return <Navigate to="/order-confirmation" replace state={placedOrder} />

  return (
    <>
      <p ref={removedMessageRef} tabIndex={-1} aria-live="polite" className="my-4 min-h-6">
        {removedMessage}
      </p>
      {cart.length === 0 ? (
        <p>Your cart is empty.</p>
      ) : items ? (
        <>
          <ul aria-label="Cart items" className="grid gap-3">
            {lines.map(({ itemId, quantity, name, price, isAvailable }) => (
              <li
                key={itemId}
                className="flex flex-wrap items-center justify-between gap-4 rounded border border-stone-300 bg-white p-4"
              >
                <div className="min-w-40 flex-1">
                  <h2 className="font-semibold">{name}</h2>
                  {isAvailable ? (
                    <p className="mt-1 text-stone-700">{formatRupees(price)} each</p>
                  ) : (
                    <p className="mt-1 text-red-800">
                      No longer on offer. Remove it to place your order.
                    </p>
                  )}
                </div>
                {isAvailable && (
                  <>
                    <label className="flex items-center gap-2">
                      <span>
                        Quantity<span className="sr-only">: {name}</span>
                      </span>
                      <select
                        name={`quantity-${itemId}`}
                        value={quantity}
                        disabled={isPlacingOrder}
                        onChange={(event) =>
                          setQuantity(templeId, itemId, Number(event.target.value))
                        }
                        className="min-h-11 rounded border border-stone-500 bg-white px-3 py-2 disabled:bg-stone-200"
                      >
                        {quantityOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p className="min-w-16 text-right font-medium">
                      {formatRupees(price * quantity)}
                    </p>
                  </>
                )}
                <button
                  type="button"
                  disabled={isPlacingOrder}
                  onClick={() => removeLine(itemId, name)}
                  className="min-h-11 rounded border border-red-800 px-3 py-2 font-medium text-red-800 hover:bg-red-50 disabled:border-stone-500 disabled:bg-stone-200 disabled:text-stone-700"
                >
                  Remove<span className="sr-only">: {name}</span>
                </button>
              </li>
            ))}
          </ul>
          <p aria-live="polite" className="mt-4 text-right text-xl font-bold">
            Total: {formatRupees(total)}
          </p>
          <OrderForm templeId={templeId} lines={cart} canOrder={canOrder} />
        </>
      ) : errorUpdateCount > 0 ? (
        <ErrorMessage
          message="Your cart items could not be loaded."
          onRetry={retry}
          isRetrying={isFetching}
        />
      ) : (
        <LoadingMessage label="Loading your cart…" />
      )}
    </>
  )
}
