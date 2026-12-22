import { useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { nanoid } from 'nanoid'
import { useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useCartStore } from '../store/cartStore'
import { createOrder } from './mockApi'
import type { CreateOrderRequest } from './types'

type OrderDetails = Omit<CreateOrderRequest, 'idempotencyKey'>

function placeOrderKey(templeId: string) {
  return ['placeOrder', templeId]
}

export function useIsPlacingOrder(templeId: string): boolean {
  return useIsMutating({ mutationKey: placeOrderKey(templeId) }) > 0
}

export function usePlaceOrder(templeId: string) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const removeOrdered = useCartStore((state) => state.removeOrdered)
  const lastAttempt = useRef({ details: '', idempotencyKey: '' })
  const mutationKey = placeOrderKey(templeId)

  const { mutate, error } = useMutation({
    mutationKey,
    mutationFn: createOrder,
    onSuccess: (order, { lines }) => {
      removeOrdered(templeId, lines)
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
      navigate('/order-confirmation', { replace: true, state: order })
    },
  })

  function placeOrder(order: OrderDetails, onError: () => void) {
    if (queryClient.isMutating({ mutationKey }) > 0) return
    const details = JSON.stringify(order)
    if (lastAttempt.current.details !== details) {
      lastAttempt.current = { details, idempotencyKey: nanoid() }
    }
    mutate({ ...order, idempotencyKey: lastAttempt.current.idempotencyKey }, { onError })
  }

  return { placeOrder, error }
}
