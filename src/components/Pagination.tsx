interface PaginationProps {
  page: number
  totalPages: number
  isDisabled: boolean
  onChange: (page: number) => void
}

const buttonClass =
  'min-h-11 rounded border border-stone-500 bg-white px-4 font-medium hover:bg-stone-100 disabled:border-stone-300 disabled:text-stone-500'

export default function Pagination({ page, totalPages, isDisabled, onChange }: PaginationProps) {
  return (
    <nav aria-label="Order pages" className="mt-6 flex items-center justify-between gap-2">
      <button
        type="button"
        className={buttonClass}
        disabled={isDisabled || page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <p>
        Page {page} of {totalPages}
      </p>
      <button
        type="button"
        className={buttonClass}
        disabled={isDisabled || page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </nav>
  )
}
