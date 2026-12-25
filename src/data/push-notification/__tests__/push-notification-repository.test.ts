import { clients } from '@/core/network/clients'

import { pushNotificationRepository } from '../push-notification-repository'

jest.mock('@/core/network/clients', () => ({
  clients: { marketing: { put: jest.fn() } },
}))

const put = jest.mocked(clients.marketing.put)

describe('pushNotificationRepository.updateStatus', () => {
  it('батлахдаа actionMfaToken-ийг body-д илгээнэ', async () => {
    put.mockResolvedValueOnce({
      data: { code: 0, msg: 'ok', data: { pid: 'p1', status: 'PROCESSING' } },
    })

    const item = await pushNotificationRepository.updateStatus(
      'p1',
      'PROCESSING',
      'signed',
    )

    expect(item.status).toBe('PROCESSING')
    expect(put).toHaveBeenCalledWith('/push-notification/p1/status', {
      status: 'PROCESSING',
      actionMfaToken: 'signed',
    })
  })
})
