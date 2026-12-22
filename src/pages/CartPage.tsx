import { Link, useParams } from 'react-router-dom'
import { useTemples } from '../api/queries'
import Cart from '../components/Cart'
import ErrorMessage from '../components/ErrorMessage'
import LoadingMessage from '../components/LoadingMessage'

export default function CartPage() {
  const { templeId } = useParams()
  const { data: temples, errorUpdateCount, isFetching, refetch } = useTemples()
  const temple = temples?.find((entry) => entry.id === templeId)

  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Your cart</h1>
      {temple ? (
        <>
          <p>{temple.name}</p>
          <Link
            to={`/?temple=${temple.id}`}
            className="mt-2 inline-block text-amber-800 underline"
          >
            Back to prasadam items
          </Link>
          <Cart key={temple.id} templeId={temple.id} />
        </>
      ) : temples ? (
        <>
          <p>This temple was not found.</p>
          <Link to="/" className="mt-2 inline-block text-amber-800 underline">
            Choose a temple
          </Link>
        </>
      ) : errorUpdateCount > 0 ? (
        <ErrorMessage
          message="The temple could not be loaded."
          onRetry={refetch}
          isRetrying={isFetching}
        />
      ) : (
        <LoadingMessage label="Loading temple…" />
      )}
    </>
  )
}
