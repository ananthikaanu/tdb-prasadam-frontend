import {
  hashKey,
  useIsMutating,
  useMutation,
  useMutationState,
  useQueryClient,
  type MutationState,
} from '@tanstack/react-query'
import { nanoid } from 'nanoid'
import { useCallback } from 'react'
import { useCartStore } from '../store/cartStore'
import { createOrder } from './mockApi'
import type { CreateOrderRequest, Order } from './types'

type OrderAttempt = MutationState<Order, Error, CreateOrderRequest>
type OrderDetails = Omit<CreateOrderRequest, 'idempotencyKey'>

const placeOrderKey = ['placeOrder']

export function useIsPlacingOrder(templeId: string): boolean {
  return useIsMutating({ mutationKey: [...placeOrderKey, templeId] }) > 0
}

export function useLastAttempt(templeId: string): OrderAttempt | undefined {
  return useMutationState<OrderAttempt>({
    filters: { mutationKey: [...placeOrderKey, templeId] },
  }).at(-1)
}

export function useUnseenOrders(): Order[] {
  const attempts = useMutationState<OrderAttempt>({
    filters: { mutationKey: placeOrderKey, status: 'success' },
  })
  return attempts.flatMap(({ data }) => data ?? [])
}

export function useMarkOrderSeen() {
  const queryClient = useQueryClient()

  return useCallback(
    (templeId: string) => {
      const mutations = queryClient.getMutationCache()
      mutations
        .findAll({ mutationKey: [...placeOrderKey, templeId], status: 'success' })
        .forEach((mutation) => mutations.remove(mutation))
    },
    [queryClient],
  )
}

export function usePlaceOrder(templeId: string) {
  const queryClient = useQueryClient()
  const removeOrdered = useCartStore((state) => state.removeOrdered)
  const lastAttempt = useLastAttempt(templeId)
  const mutationKey = [...placeOrderKey, templeId]

  const { mutate } = useMutation({
    mutationKey,
    mutationFn: createOrder,
    gcTime: Infinity,
    onSuccess: (_order, { lines }) => {
      const mutations = queryClient.getMutationCache()
      mutations
        .findAll({ mutationKey, status: 'error' })
        .forEach((mutation) => mutations.remove(mutation))
      removeOrdered(templeId, lines)
      void queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })

  function placeOrder(order: OrderDetails, onError: () => void) {
    if (queryClient.isMutating({ mutationKey }) > 0) return
    const failed = lastAttempt?.status === 'error' ? lastAttempt.variables : undefined
    const retry = failed && { ...order, idempotencyKey: failed.idempotencyKey }
    const isSameOrder = retry && hashKey([retry]) === hashKey([failed])
    mutate(isSameOrder ? retry : { ...order, idempotencyKey: nanoid() }, { onError })
  }

  return { placeOrder, lastAttempt }
}
