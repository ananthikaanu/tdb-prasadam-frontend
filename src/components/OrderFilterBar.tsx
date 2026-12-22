import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router-dom'
import { useDebouncedCallback } from 'use-debounce'
import { ORDER_STATUSES } from '../api/types'
import { FILTER_NAVIGATION, type OrderFilters } from '../utils/orderFilters'
import { orderStatusLabels } from '../utils/orderStatus'

const TYPING_DELAY_MS = 300
const fieldClass = 'mt-1 block h-11 w-full min-w-0 rounded border border-stone-500 bg-white px-3'

interface OrderFilterBarProps {
  filters: OrderFilters
  onChange: (filters: OrderFilters, options?: { replace: boolean }) => void
}

export default function OrderFilterBar({ filters, onChange }: OrderFilterBarProps) {
  const [draft, setDraft] = useState({ date: filters.date, phone: filters.phone })
  const location = useLocation()
  const [draftLocation, setDraftLocation] = useState(location)
  const navigationType = useNavigationType()
  const isExternalNavigation = navigationType === 'POP' || location.state !== FILTER_NAVIGATION

  if (location !== draftLocation) {
    setDraftLocation(location)
    if (isExternalNavigation) setDraft({ date: filters.date, phone: filters.phone })
  }

  const applyDraft = useDebouncedCallback((next: typeof draft) => {
    if (next.date === filters.date && next.phone.trim() === filters.phone) return
    onChange({ ...filters, ...next, page: 1 }, { replace: true })
  }, TYPING_DELAY_MS)

  useEffect(() => {
    if (isExternalNavigation) applyDraft.cancel()
  }, [location, isExternalNavigation, applyDraft])

  function changeDraft(change: Partial<typeof draft>) {
    const next = { ...draft, ...change }
    setDraft(next)
    applyDraft(next)
  }

  function changeStatus(value: string) {
    applyDraft.cancel()
    const status = ORDER_STATUSES.find((entry) => entry === value) ?? ''
    onChange({ ...filters, ...draft, status, page: 1 })
  }

  return (
    <search aria-label="Filter orders">
      <form
        className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
        onSubmit={(event) => {
          event.preventDefault()
          applyDraft.flush()
        }}
      >
        <label className="min-w-0 font-medium">
          Collection date
          <input
            type="date"
            name="date"
            max="9999-12-31"
            className={fieldClass}
            value={draft.date}
            onChange={(event) => changeDraft({ date: event.target.value })}
          />
        </label>
        <label className="min-w-0 font-medium">
          Status
          <select
            name="status"
            className={fieldClass}
            value={filters.status}
            onChange={(event) => changeStatus(event.target.value)}
          >
            <option value="">All</option>
            {ORDER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {orderStatusLabels[status]}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-0 font-medium">
          Phone number
          <input
            type="tel"
            name="phone"
            autoComplete="off"
            className={fieldClass}
            value={draft.phone}
            onChange={(event) => changeDraft({ phone: event.target.value })}
          />
        </label>
        <Link
          to="/orders"
          className="flex h-11 items-center justify-self-start rounded px-3 font-medium text-amber-900 underline"
        >
          Clear filters
        </Link>
      </form>
    </search>
  )
}
