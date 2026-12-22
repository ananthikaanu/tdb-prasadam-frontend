import { useQuery } from '@tanstack/react-query'
import { getItems, getTemples } from './mockApi'

export function useTemples() {
  return useQuery({ queryKey: ['temples'], queryFn: getTemples })
}

export function useItems(templeId: string) {
  return useQuery({ queryKey: ['items', templeId], queryFn: () => getItems(templeId) })
}
