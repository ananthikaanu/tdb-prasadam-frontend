import { useState } from 'react'
import { useIsPlacingOrder } from '../api/placeOrder'
import { useItems } from '../api/queries'
import type { PrasadamItem } from '../api/types'
import { MAX_QUANTITY, useCart, useCartStore } from '../store/cartStore'
import { formatRupees } from '../utils/currency'
import ErrorMessage from './ErrorMessage'

interface TempleItemsProps {
  templeId: string
  search: string
  onSearchChange: (search: string) => void
  onRetrySuccess: () => void
}

export default function TempleItems({
  templeId,
  search,
  onSearchChange,
  onRetrySuccess,
}: TempleItemsProps) {
  const { data: items, errorUpdateCount, isFetching, refetch } = useItems(templeId)
  const cart = useCart(templeId)
  const isPlacingOrder = useIsPlacingOrder(templeId)
  const addItem = useCartStore((state) => state.addItem)
  const [announcement, setAnnouncement] = useState('')

  function quantityInCart(itemId: string) {
    return cart.find((line) => line.itemId === itemId)?.quantity ?? 0
  }

  function addToCart(item: PrasadamItem) {
    if (isPlacingOrder) {
      setAnnouncement('Your order is being placed. Please wait.')
      return
    }
    const quantity = quantityInCart(item.id)
    if (quantity >= MAX_QUANTITY) {
      setAnnouncement(`You can order up to ${MAX_QUANTITY} of ${item.name}.`)
      return
    }
    addItem(templeId, item.id)
    setAnnouncement(`${item.name} added. ${quantity + 1} in cart.`)
  }

  async function retry() {
    const { isSuccess } = await refetch()
    if (isSuccess) onRetrySuccess()
  }

  const activeItems = items?.filter((item) => item.active) ?? []
  const searchText = search.trim().toLowerCase()
  const matches = activeItems.filter((item) => item.name.toLowerCase().includes(searchText))
  const hasFailed = !items && errorUpdateCount > 0

  function statusText() {
    if (hasFailed) return ''
    if (!items) return 'Loading items…'
    if (activeItems.length === 0) return 'This temple has no items on offer right now.'
    if (matches.length === 0) return `No items match “${search.trim()}”.`
    return matches.length === 1 ? '1 item' : `${matches.length} items`
  }

  return (
    <>
      {hasFailed && (
        <ErrorMessage
          message="The prasadam items could not be loaded."
          onRetry={retry}
          isRetrying={isFetching}
        />
      )}
      {activeItems.length > 0 && (
        <>
          <label htmlFor="item-search" className="block font-medium">
            Search items
          </label>
          <input
            id="item-search"
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            autoComplete="off"
            className="mt-1 min-h-11 w-full rounded border border-stone-500 bg-white px-3 py-2 sm:max-w-md"
          />
        </>
      )}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <output className="my-4 block break-words text-stone-700">{statusText()}</output>
      {matches.length > 0 && (
        <ul aria-label="Prasadam items" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((item) => {
            const quantity = quantityInCart(item.id)
            return (
              <li key={item.id} className="rounded border border-stone-300 bg-white p-4">
                <h2 className="font-semibold">{item.name}</h2>
                <p className="mt-1 text-stone-700">{formatRupees(item.price)}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    aria-disabled={isPlacingOrder || quantity >= MAX_QUANTITY}
                    onClick={() => addToCart(item)}
                    className="min-h-11 rounded bg-amber-900 px-4 py-2 font-medium text-white hover:bg-amber-800 aria-disabled:bg-stone-600"
                  >
                    Add to cart<span className="sr-only">: {item.name}</span>
                  </button>
                  {quantity > 0 && (
                    <span className="font-medium text-green-800">
                      {quantity} in cart{quantity >= MAX_QUANTITY && ' (maximum)'}
                    </span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
