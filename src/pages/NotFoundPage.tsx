import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <>
      <title>Page not found | TDB Prasadam</title>
      <h1 tabIndex={-1} className="text-2xl font-bold">
        Page not found
      </h1>
      <Link to="/" className="mt-2 inline-block py-2.5 text-amber-800 underline">
        Go to prasadam items
      </Link>
    </>
  )
}
