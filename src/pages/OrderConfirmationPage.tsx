import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { z } from 'zod'
import { formatRupees } from '../utils/currency'

const confirmationSchema = z.object({
  orderNumber: z.string(),
  templeName: z.string(),
  counterName: z.string(),
  total: z.number(),
})

export default function OrderConfirmationPage() {
  const { data: order } = confirmationSchema.safeParse(useLocation().state)
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  const details = order && [
    { label: 'Order number', value: order.orderNumber },
    { label: 'Temple', value: order.templeName },
    { label: 'Collection counter', value: order.counterName },
    { label: 'Total', value: formatRupees(order.total) },
  ]

  return (
    <>
      <h1 ref={headingRef} tabIndex={-1} className="mb-4 text-2xl font-bold">
        {order ? 'Order placed' : 'No order to show'}
      </h1>
      {details && (
        <>
          <p>Keep the order number to collect your prasadam.</p>
          <dl className="mt-4 grid max-w-md gap-4 rounded border border-stone-300 bg-white p-4">
            {details.map(({ label, value }) => (
              <div key={label}>
                <dt className="text-stone-700">{label}</dt>
                <dd className="text-lg font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      <Link to="/" className="mt-4 inline-block text-amber-800 underline">
        Go to prasadam items
      </Link>
    </>
  )
}
