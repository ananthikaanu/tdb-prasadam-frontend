import { z } from 'zod'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export const MAX_QUANTITY = 20

const STORAGE_KEY = 'prasadam-cart'

const cartLineSchema = z.object({
  itemId: z.string().min(1),
  quantity: z.int().min(1).max(MAX_QUANTITY),
})

const savedLinesSchema = z
  .array(cartLineSchema.nullable().catch(null))
  .catch([])
  .transform((lines) =>
    lines
      .filter((line) => line !== null)
      .filter(
        (line, index, all) => all.findIndex((other) => other.itemId === line.itemId) === index,
      ),
  )

const savedCartSchema = z.object({
  carts: z.record(z.string(), savedLinesSchema),
})

export type CartLine = z.infer<typeof cartLineSchema>

interface CartState {
  carts: Record<string, CartLine[]>
  addItem: (templeId: string, itemId: string) => void
  setQuantity: (templeId: string, itemId: string, quantity: number) => void
  removeItem: (templeId: string, itemId: string) => void
  removeOrdered: (templeId: string, orderedLines: CartLine[]) => void
}

const EMPTY_CART: CartLine[] = []

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      carts: {},
      addItem: (templeId, itemId) =>
        set(({ carts }) => {
          const lines = carts[templeId] ?? EMPTY_CART
          const updatedLines = lines.some((line) => line.itemId === itemId)
            ? lines.map((line) =>
                line.itemId === itemId
                  ? { ...line, quantity: Math.min(line.quantity + 1, MAX_QUANTITY) }
                  : line,
              )
            : [...lines, { itemId, quantity: 1 }]
          return { carts: { ...carts, [templeId]: updatedLines } }
        }),
      setQuantity: (templeId, itemId, quantity) =>
        set(({ carts }) => {
          if (!cartLineSchema.safeParse({ itemId, quantity }).success) return { carts }
          const lines = carts[templeId] ?? EMPTY_CART
          return {
            carts: {
              ...carts,
              [templeId]: lines.map((line) =>
                line.itemId === itemId ? { ...line, quantity } : line,
              ),
            },
          }
        }),
      removeItem: (templeId, itemId) =>
        set(({ carts }) => {
          const lines = carts[templeId] ?? EMPTY_CART
          return { carts: { ...carts, [templeId]: lines.filter((line) => line.itemId !== itemId) } }
        }),
      removeOrdered: (templeId, orderedLines) =>
        set(({ carts }) => {
          const lines = carts[templeId] ?? EMPTY_CART
          const remainingLines = lines.map((line) => {
            const ordered = orderedLines.find(({ itemId }) => itemId === line.itemId)
            return { ...line, quantity: line.quantity - (ordered?.quantity ?? 0) }
          })
          return {
            carts: { ...carts, [templeId]: remainingLines.filter((line) => line.quantity > 0) },
          }
        }),
    }),
    {
      name: STORAGE_KEY,
      partialize: ({ carts }) => ({ carts }),
      merge: (saved, current) => {
        const result = savedCartSchema.safeParse(saved)
        return result.success ? { ...current, ...result.data } : current
      },
    },
  ),
)

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) void useCartStore.persist.rehydrate()
})

export function useCart(templeId: string): CartLine[] {
  return useCartStore(({ carts }) => carts[templeId] ?? EMPTY_CART)
}
