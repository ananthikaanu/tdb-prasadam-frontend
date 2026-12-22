interface ErrorMessageProps {
  message: string
  onRetry: () => void
  isRetrying: boolean
}

export default function ErrorMessage({ message, onRetry, isRetrying }: ErrorMessageProps) {
  return (
    <div role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-red-900">
      <p>{message}</p>
      <button
        type="button"
        aria-disabled={isRetrying}
        onClick={() => {
          if (!isRetrying) onRetry()
        }}
        className="mt-3 min-h-11 rounded bg-red-800 px-4 py-2 font-medium text-white hover:bg-red-900 aria-disabled:cursor-wait aria-disabled:bg-stone-600"
      >
        {isRetrying ? 'Trying again…' : 'Try again'}
      </button>
    </div>
  )
}
