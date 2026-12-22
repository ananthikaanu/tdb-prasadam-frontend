import * as AlertDialog from '@radix-ui/react-alert-dialog'
import { useRef } from 'react'
import { useCancelOrder } from '../api/orderQueries'
import type { Order } from '../api/types'

interface CancelOrderDialogProps {
  order: Order
  onClose: () => void
  onFocusReturn: () => void
}

export default function CancelOrderDialog({
  order,
  onClose,
  onFocusReturn,
}: CancelOrderDialogProps) {
  const { mutate, error, isPending } = useCancelOrder()
  const isSending = useRef(false)

  function dismiss() {
    if (!isSending.current) onClose()
  }

  function confirm() {
    if (isSending.current) return
    isSending.current = true
    mutate(order.id, {
      onSuccess: onClose,
      onError: () => {
        isSending.current = false
      },
    })
  }

  return (
    <AlertDialog.Root open onOpenChange={dismiss}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 bg-black/50" />
        <AlertDialog.Content
          className="fixed top-1/2 left-1/2 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg bg-white p-6 shadow-xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            onFocusReturn()
          }}
        >
          <AlertDialog.Title className="text-lg font-bold">
            Cancel order {order.orderNumber}?
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-stone-700">
            The order for {order.devoteeName} will be cancelled. This cannot be undone.
          </AlertDialog.Description>
          {error && (
            <p role="alert" className="mt-4 rounded bg-red-50 p-3 text-red-900">
              {error.message}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <AlertDialog.Cancel
              aria-disabled={isPending}
              className="min-h-11 rounded border border-stone-500 px-4 font-medium hover:bg-stone-100 aria-disabled:opacity-60"
            >
              Keep order
            </AlertDialog.Cancel>
            <button
              type="button"
              aria-disabled={isPending}
              onClick={confirm}
              className="min-h-11 rounded bg-red-800 px-4 font-medium text-white hover:bg-red-900 aria-disabled:opacity-60"
            >
              {isPending ? 'Cancelling…' : 'Yes, cancel order'}
            </button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
