import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cancelOrder, getOrders } from './mockApi'
import type { OrdersPage, OrdersQuery } from './types'

const ordersKey = ['orders']

export function useOrders(query: OrdersQuery) {
  return useQuery({
    queryKey: [...ordersKey, query],
    queryFn: () => getOrders(query),
    placeholderData: keepPreviousData,
  })
}

export function useCancelOrder() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: cancelOrder,
    onSuccess: (cancelled) => {
      queryClient.setQueriesData<OrdersPage>(
        { queryKey: ordersKey },
        (page) =>
          page && {
            ...page,
            orders: page.orders.map((order) => (order.id === cancelled.id ? cancelled : order)),
          },
      )
      return queryClient.invalidateQueries({ queryKey: ordersKey, refetchType: 'none' })
    },
  })
}
