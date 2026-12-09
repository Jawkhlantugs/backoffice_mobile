import { QueryClient } from '@tanstack/react-query'

import { supportTicketRepository } from '@/data/support-ticket/support-ticket-repository'
import type { SupportTicket } from '@/data/support-ticket/support-ticket-model'
import { loadSupportTicket, ticketQueryKeys } from '@/hooks/use-support-tickets'
import { messages } from '@/lib/messages'

jest.mock('@/data/support-ticket/support-ticket-repository', () => ({
  supportTicketRepository: { list: jest.fn() },
}))

const list = jest.mocked(supportTicketRepository.list)

function ticket(id: string): SupportTicket {
  return { id } as SupportTicket
}

function page(items: SupportTicket[]) {
  return { items, total: items.length }
}

describe('loadSupportTicket', () => {
  let queryClient: QueryClient

  beforeEach(() => {
    queryClient = new QueryClient()
    list.mockReset()
  })

  // gc timer-ууд jest-ийг хаагдуулахгүй байлгадаг.
  afterEach(() => queryClient.clear())

  it('cache-д байгаа ticket-ийг API дуудахгүй буцаана', async () => {
    queryClient.setQueryData(ticketQueryKeys.list(), page([ticket('a')]))

    await expect(loadSupportTicket(queryClient, 'a')).resolves.toEqual(
      ticket('a'),
    )
    expect(list).not.toHaveBeenCalled()
  })

  it('cache-д байхгүй шинэ ticket-ийг эхний хуудсыг дахин татаж олно', async () => {
    queryClient.setQueryData(ticketQueryKeys.list(), page([ticket('old')]))
    list.mockResolvedValue(page([ticket('new'), ticket('old')]))

    await expect(loadSupportTicket(queryClient, 'new')).resolves.toEqual(
      ticket('new'),
    )
    expect(list).toHaveBeenCalledWith({ page: 1, pageSize: 20 })
    expect(queryClient.getQueryData(ticketQueryKeys.list())).toEqual(
      page([ticket('new'), ticket('old')]),
    )
  })

  it('дахин татсан ч олдохгүй бол алдаа', async () => {
    list.mockResolvedValue(page([ticket('other')]))

    await expect(loadSupportTicket(queryClient, 'missing')).rejects.toThrow(
      messages.supportTickets.notInList,
    )
  })
})
