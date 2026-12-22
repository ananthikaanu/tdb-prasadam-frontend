import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import * as mockApi from '../api/mockApi'
import { createGate } from '../test/createGate'
import { renderWithProviders } from '../test/renderWithProviders'
import ItemsPage from './ItemsPage'

const { apiConfig, getItems } = mockApi

function holdItems() {
  const { open, opened } = createGate()
  vi.spyOn(mockApi, 'getItems').mockImplementation(async (templeId) => {
    await opened
    return getItems(templeId)
  })
  return open
}

async function itemNames() {
  const list = await screen.findByRole('list', { name: 'Prasadam items' })
  return within(list)
    .getAllByRole('heading')
    .map((heading) => heading.textContent)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ItemsPage', () => {
  it('asks for a temple and then shows its items with prices', async () => {
    const { user } = renderWithProviders(<ItemsPage />)
    expect(screen.getByRole('status')).toHaveTextContent('Loading temples…')

    const select = await screen.findByRole('combobox', { name: 'Temple' })
    expect(screen.getByText('Choose a temple to see its prasadam.')).toBeInTheDocument()

    const releaseItems = holdItems()
    await user.selectOptions(select, 'sabarimala')
    expect(screen.getByRole('status')).toHaveTextContent('Loading items…')
    releaseItems()
    const aravana = (await screen.findByRole('heading', { name: 'Aravana' })).closest('li')
    expect(aravana).toHaveTextContent('₹100')
  })

  it('asks for a temple when the one in the address is unknown', async () => {
    renderWithProviders(<ItemsPage />, '/?temple=unknown')
    expect(await screen.findByText(/This temple was not found/)).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Temple' })).toHaveValue('')
  })

  it('shows Aravana and hides other items when typing "ara"', async () => {
    const { user } = renderWithProviders(<ItemsPage />, '/?temple=sabarimala')
    await user.type(await screen.findByRole('searchbox', { name: 'Search items' }), 'ara')
    expect(await itemNames()).toEqual(['Aravana'])
  })

  it('announces the number of items in one status that stays mounted', async () => {
    const releaseItems = holdItems()
    const { user } = renderWithProviders(<ItemsPage />, '/?temple=sabarimala')
    const status = await screen.findByText('Loading items…')
    releaseItems()
    const search = await screen.findByRole('searchbox', { name: 'Search items' })
    expect(screen.getByRole('status')).toBe(status)
    expect(status).toHaveTextContent('8 items')

    await user.type(search, 'ara')
    expect(status).toHaveTextContent('1 item')
    await user.type(search, 'x')
    expect(status).toHaveTextContent('No items match “arax”.')
  })

  it('restores the search from the address, ignoring case and outer spaces', async () => {
    renderWithProviders(<ItemsPage />, '/?temple=sabarimala&search=%20ARA%20')
    expect(await itemNames()).toEqual(['Aravana'])
    expect(screen.getByRole('searchbox', { name: 'Search items' })).toHaveValue(' ARA ')
  })

  it('does not offer inactive items', async () => {
    renderWithProviders(<ItemsPage />, '/?temple=sabarimala')
    const names = await itemNames()
    expect(names).toContain('Ney Payasam')
    expect(names).not.toContain('Kadala Payasam')
  })

  it('says when no items match and recovers when the search is cleared', async () => {
    const { user } = renderWithProviders(<ItemsPage />, '/?temple=sabarimala')
    const search = await screen.findByRole('searchbox', { name: 'Search items' })
    await user.type(search, 'laddu')
    expect(screen.getByRole('status')).toHaveTextContent('No items match “laddu”.')
    expect(screen.queryByRole('list')).not.toBeInTheDocument()

    await user.clear(search)
    expect(await itemNames()).toHaveLength(8)
  })

  it('says when the temple has no items on offer', async () => {
    vi.spyOn(mockApi, 'getItems').mockResolvedValue([
      { id: 'one', templeId: 'sabarimala', name: 'Aravana', price: 100, active: false },
    ])
    renderWithProviders(<ItemsPage />, '/?temple=sabarimala')
    expect(await screen.findByText('This temple has no items on offer right now.')).toBeInTheDocument()
  })

  it('shows only the new items and clears the search when the temple changes', async () => {
    const { user } = renderWithProviders(<ItemsPage />, '/?temple=sabarimala&search=ara')
    expect(await itemNames()).toEqual(['Aravana'])

    await user.selectOptions(screen.getByRole('combobox', { name: 'Temple' }), 'ettumanoor')
    expect(screen.queryByText('Aravana')).not.toBeInTheDocument()

    const names = await itemNames()
    expect(names).toContain('Palpayasam')
    expect(names).not.toContain('Aravana')
    expect(screen.getByRole('searchbox', { name: 'Search items' })).toHaveValue('')
  })

  it('loads the temples after a failure and a retry', async () => {
    apiConfig.failureRate = 1
    const { user } = renderWithProviders(<ItemsPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('The temples could not be loaded.')

    apiConfig.failureRate = 0
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('combobox', { name: 'Temple' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Prasadam items' })).toHaveFocus()
  })

  it('keeps the error visible during an items retry, then shows the items', async () => {
    const { user } = renderWithProviders(<ItemsPage />)
    const select = await screen.findByRole('combobox', { name: 'Temple' })
    apiConfig.failureRate = 1
    await user.selectOptions(select, 'sabarimala')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The prasadam items could not be loaded.',
    )

    apiConfig.failureRate = 0
    const releaseItems = holdItems()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(screen.getByRole('button', { name: 'Trying again…' })).toHaveFocus()
    releaseItems()
    expect(await itemNames()).toContain('Aravana')
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(screen.getByRole('heading', { name: 'Prasadam items' })).toHaveFocus()
  })

  it('leaves focus alone when the devotee moves on during a retry', async () => {
    const { user } = renderWithProviders(<ItemsPage />)
    const select = await screen.findByRole('combobox', { name: 'Temple' })
    apiConfig.failureRate = 1
    await user.selectOptions(select, 'sabarimala')
    await screen.findByRole('alert')

    apiConfig.failureRate = 0
    const releaseItems = holdItems()
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    await user.click(select)
    releaseItems()
    expect(await itemNames()).toContain('Aravana')
    expect(select).toHaveFocus()
  })

  it('has no detectable accessibility violations', async () => {
    const { container } = renderWithProviders(<ItemsPage />, '/?temple=sabarimala')
    await itemNames()
    expect((await axe(container)).violations).toEqual([])
  })
})
