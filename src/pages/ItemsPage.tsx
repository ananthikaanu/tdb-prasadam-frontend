import { useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTemples } from '../api/queries'
import ErrorMessage from '../components/ErrorMessage'
import LoadingMessage from '../components/LoadingMessage'
import TempleItems from '../components/TempleItems'

export default function ItemsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { data: temples, errorUpdateCount, isFetching, refetch } = useTemples()
  const headingRef = useRef<HTMLHeadingElement>(null)

  const templeId = searchParams.get('temple')
  const search = searchParams.get('search') ?? ''
  const temple = temples?.find((entry) => entry.id === templeId)

  function changeSearch(text: string) {
    const params = new URLSearchParams(searchParams)
    if (text) params.set('search', text)
    else params.delete('search')
    setSearchParams(params, { replace: true })
  }

  function focusHeading() {
    const focused = document.activeElement
    if (!focused || focused === document.body || focused.closest('[role="alert"]')) {
      headingRef.current?.focus()
    }
  }

  async function retryTemples() {
    const { isSuccess } = await refetch()
    if (isSuccess) focusHeading()
  }

  return (
    <>
      <h1 ref={headingRef} tabIndex={-1} className="mb-4 text-2xl font-bold">Prasadam items</h1>
      {temples ? (
        <>
          <label htmlFor="temple" className="block font-medium">
            Temple
          </label>
          <select
            id="temple"
            value={temple?.id ?? ''}
            onChange={(event) => setSearchParams({ temple: event.target.value })}
            className="mt-1 mb-6 w-full rounded border border-stone-500 bg-white px-3 py-2 sm:max-w-md"
          >
            <option value="" disabled>
              Choose a temple
            </option>
            {temples.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          {temple ? (
            <TempleItems
              templeId={temple.id}
              search={search}
              onSearchChange={changeSearch}
              onRetrySuccess={focusHeading}
            />
          ) : (
            <p>
              {templeId && 'This temple was not found. '}
              Choose a temple to see its prasadam.
            </p>
          )}
        </>
      ) : errorUpdateCount > 0 ? (
        <ErrorMessage
          message="The temples could not be loaded."
          onRetry={retryTemples}
          isRetrying={isFetching}
        />
      ) : (
        <LoadingMessage label="Loading temples…" />
      )}
    </>
  )
}
