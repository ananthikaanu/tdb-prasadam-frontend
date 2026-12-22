import { describe, expect, it } from 'vitest'
import { MAX_QUANTITY, useCartStore } from './cartStore'

const STORAGE_KEY = 'prasadam-cart'

function cart(templeId = 'sabarimala') {
  return useCartStore.getState().carts[templeId]
}

describe('cartStore', () => {
  it('adds an item once and then raises its quantity', () => {
    const { addItem } = useCartStore.getState()
    addItem('sabarimala', 'sab-aravana')
    addItem('sabarimala', 'sab-aravana')
    addItem('sabarimala', 'sab-appam')
    expect(cart()).toEqual([
      { itemId: 'sab-aravana', quantity: 2 },
      { itemId: 'sab-appam', quantity: 1 },
    ])
  })

  it('stops at the largest quantity allowed', () => {
    const { addItem, setQuantity } = useCartStore.getState()
    addItem('sabarimala', 'sab-aravana')
    setQuantity('sabarimala', 'sab-aravana', MAX_QUANTITY)
    addItem('sabarimala', 'sab-aravana')
    expect(cart()).toEqual([{ itemId: 'sab-aravana', quantity: MAX_QUANTITY }])
  })

  it.each([0, 1.5, MAX_QUANTITY + 1, Number.NaN])('ignores a quantity of %s', (quantity) => {
    const { addItem, setQuantity } = useCartStore.getState()
    addItem('sabarimala', 'sab-aravana')
    setQuantity('sabarimala', 'sab-aravana', quantity)
    expect(cart()).toEqual([{ itemId: 'sab-aravana', quantity: 1 }])
  })

  it('keeps a separate cart for each temple', () => {
    const { addItem, removeItem } = useCartStore.getState()
    addItem('sabarimala', 'sab-aravana')
    addItem('sabarimala', 'sab-appam')
    addItem('ettumanoor', 'ett-modakam')

    removeItem('sabarimala', 'sab-aravana')
    expect(cart()).toEqual([{ itemId: 'sab-appam', quantity: 1 }])

    removeItem('sabarimala', 'sab-appam')
    expect(cart()).toEqual([])
    expect(cart('ettumanoor')).toEqual([{ itemId: 'ett-modakam', quantity: 1 }])
  })

  it('removes only the ordered quantities', () => {
    useCartStore.setState({
      carts: {
        sabarimala: [
          { itemId: 'sab-aravana', quantity: 3 },
          { itemId: 'sab-appam', quantity: 1 },
          { itemId: 'sab-malar', quantity: 1 },
        ],
      },
    })
    useCartStore.getState().removeOrdered('sabarimala', [
      { itemId: 'sab-aravana', quantity: 2 },
      { itemId: 'sab-appam', quantity: 1 },
    ])
    expect(cart()).toEqual([
      { itemId: 'sab-aravana', quantity: 1 },
      { itemId: 'sab-malar', quantity: 1 },
    ])
  })

  it('restores a saved cart', async () => {
    const carts = { sabarimala: [{ itemId: 'sab-aravana', quantity: 2 }] }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { carts }, version: 0 }))
    await useCartStore.persist.rehydrate()
    expect(useCartStore.getState().carts).toEqual(carts)
  })

  it('picks up a change made in another tab and keeps it when saving', () => {
    useCartStore.getState().addItem('sabarimala', 'sab-appam')
    const carts = { sabarimala: [{ itemId: 'sab-aravana', quantity: 1 }] }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { carts }, version: 0 }))
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }))
    expect(cart()).toEqual([{ itemId: 'sab-aravana', quantity: 1 }])

    useCartStore.getState().addItem('sabarimala', 'sab-appam')
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '')).toMatchObject({
      state: {
        carts: {
          sabarimala: [
            { itemId: 'sab-aravana', quantity: 1 },
            { itemId: 'sab-appam', quantity: 1 },
          ],
        },
      },
    })
  })

  it('drops only the damaged and repeated lines of a saved cart', async () => {
    const carts = {
      sabarimala: [
        { itemId: 'sab-aravana', quantity: MAX_QUANTITY + 5 },
        { itemId: 'sab-appam', quantity: 2 },
        { itemId: 'sab-appam', quantity: 3 },
        null,
      ],
      ettumanoor: [{ itemId: 'ett-modakam', quantity: 1 }],
      other: 'not a list',
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ state: { carts }, version: 0 }))
    await useCartStore.persist.rehydrate()
    expect(useCartStore.getState().carts).toEqual({
      sabarimala: [{ itemId: 'sab-appam', quantity: 2 }],
      ettumanoor: [{ itemId: 'ett-modakam', quantity: 1 }],
      other: [],
    })
  })

  it.each([
    'not json',
    'null',
    '{"state":{"carts":[]},"version":0}',
  ])('starts with an empty cart when storage holds %s', async (saved) => {
    localStorage.setItem(STORAGE_KEY, saved)
    await useCartStore.persist.rehydrate()
    expect(useCartStore.getState().carts).toEqual({})
  })
})
