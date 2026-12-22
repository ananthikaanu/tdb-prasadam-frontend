import { useItems } from '../api/queries'
import { formatRupees } from '../utils/currency'
import ErrorMessage from './ErrorMessage'
import LoadingMessage from './LoadingMessage'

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

  async function retry() {
    const { isSuccess } = await refetch()
    if (isSuccess) onRetrySuccess()
  }

  if (!items) {
    return errorUpdateCount > 0 ? (
      <ErrorMessage
        message="The prasadam items could not be loaded."
        onRetry={retry}
        isRetrying={isFetching}
      />
    ) : (
      <LoadingMessage label="Loading items…" />
    )
  }

  const activeItems = items.filter((item) => item.active)
  if (activeItems.length === 0) {
    return <output className="block">This temple has no items on offer right now.</output>
  }

  const searchText = search.trim().toLowerCase()
  const matches = activeItems.filter((item) => item.name.toLowerCase().includes(searchText))

  return (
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
        className="mt-1 w-full rounded border border-stone-500 bg-white px-3 py-2 sm:max-w-md"
      />
      {matches.length === 0 ? (
        <output className="mt-6 block break-words">
          No items match “{search.trim()}”.
        </output>
      ) : (
        <ul aria-label="Prasadam items" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((item) => (
            <li key={item.id} className="rounded border border-stone-300 bg-white p-4">
              <h2 className="font-semibold">{item.name}</h2>
              <p className="mt-1 text-stone-700">{formatRupees(item.price)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
