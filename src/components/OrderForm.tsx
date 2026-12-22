import { zodResolver } from '@hookform/resolvers/zod'
import { useRef } from 'react'
import { useForm } from 'react-hook-form'
import { useIsPlacingOrder, usePlaceOrder } from '../api/placeOrder'
import { useCounters } from '../api/queries'
import type { CartLine } from '../store/cartStore'
import { todayInKolkata } from '../utils/date'
import { focusAfterRetry } from '../utils/focus'
import { orderSchema, type OrderFormInput, type OrderFormValues } from '../utils/orderSchema'
import ErrorMessage from './ErrorMessage'
import FormField from './FormField'

const inputClass =
  'mt-1 min-h-11 w-full rounded border border-stone-500 bg-white px-3 py-2 disabled:bg-stone-200 aria-invalid:border-red-800'

interface OrderFormProps {
  templeId: string
  lines: CartLine[]
  canOrder: boolean
}

export default function OrderForm({ templeId, lines, canOrder }: OrderFormProps) {
  const { data: counters, errorUpdateCount, isFetching, refetch } = useCounters(templeId)
  const { placeOrder, lastAttempt } = usePlaceOrder(templeId)
  const isPlacingOrder = useIsPlacingOrder(templeId)
  const submitRef = useRef<HTMLButtonElement>(null)
  const {
    register,
    handleSubmit,
    setFocus,
    formState: { errors },
  } = useForm<OrderFormInput, unknown, OrderFormValues>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      devoteeName: lastAttempt?.variables?.devoteeName ?? '',
      phone: lastAttempt?.variables?.phone ?? '',
      counterId: lastAttempt?.variables?.counterId ?? '',
      collectionDate: lastAttempt?.variables?.collectionDate ?? '',
    },
  })

  function fieldProps(name: keyof OrderFormInput) {
    return {
      id: name,
      'aria-required': true,
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? `${name}-error` : undefined,
      className: inputClass,
      ...register(name),
    }
  }

  async function retryCounters() {
    const { isSuccess } = await refetch()
    if (isSuccess) focusAfterRetry(() => setFocus('counterId'))
  }

  function submitOrder(details: OrderFormValues) {
    if (!canOrder) return
    placeOrder({ templeId, ...details, lines }, () =>
      focusAfterRetry(() => submitRef.current?.focus()),
    )
  }

  return (
    <form
      noValidate
      aria-labelledby="order-form-title"
      onSubmit={(event) => void handleSubmit(submitOrder)(event)}
      className="mt-8 grid max-w-md gap-4"
    >
      <h2 id="order-form-title" className="text-xl font-bold">
        Collection details
      </h2>
      <fieldset disabled={isPlacingOrder} className="grid gap-4">
        <FormField id="devoteeName" label="Devotee’s name" error={errors.devoteeName?.message}>
          <input type="text" autoComplete="name" {...fieldProps('devoteeName')} />
        </FormField>
        <FormField id="phone" label="Phone number" error={errors.phone?.message}>
          <input type="tel" autoComplete="tel" {...fieldProps('phone')} />
        </FormField>
        <FormField id="counterId" label="Collection counter" error={errors.counterId?.message}>
          <select {...fieldProps('counterId')}>
            <option value="">
              {counters || errorUpdateCount > 0 ? 'Choose a counter' : 'Loading counters…'}
            </option>
            {counters?.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </FormField>
        {!counters && errorUpdateCount > 0 && (
          <ErrorMessage
            message="The collection counters could not be loaded."
            onRetry={retryCounters}
            isRetrying={isFetching}
          />
        )}
        <FormField id="collectionDate" label="Collection date" error={errors.collectionDate?.message}>
          <input type="date" min={todayInKolkata()} {...fieldProps('collectionDate')} />
        </FormField>
      </fieldset>
      {lastAttempt?.status === 'error' && (
        <p role="alert" className="rounded border border-red-300 bg-red-50 p-4 text-red-900">
          Your order was not placed. {lastAttempt.error?.message}
        </p>
      )}
      {!canOrder && (
        <p id="order-blocked" className="text-red-800">
          Remove items that are no longer on offer to continue.
        </p>
      )}
      <output className="sr-only">{isPlacingOrder && 'Placing your order. Please wait.'}</output>
      <button
        ref={submitRef}
        type="submit"
        aria-disabled={isPlacingOrder || !canOrder}
        aria-describedby={canOrder ? undefined : 'order-blocked'}
        className="min-h-11 rounded bg-amber-900 px-4 py-2 font-medium text-white hover:bg-amber-800 aria-disabled:bg-stone-600"
      >
        {isPlacingOrder ? 'Placing order…' : 'Place order'}
      </button>
    </form>
  )
}
