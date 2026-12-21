import { clients } from '@/core/network/clients'

import { userSecurityRepository } from '../user-security-repository'

jest.mock('@/core/network/clients', () => ({
  clients: { compliance: { post: jest.fn() } },
}))

const post = jest.mocked(clients.compliance.post)

describe('хориг солих хүсэлт', () => {
  it('actionMfaToken-ийг body-д илгээнэ', async () => {
    post.mockResolvedValueOnce({ data: { code: 0, data: { uid: 'u-1' } } })

    await userSecurityRepository.withdrawBan('u-1', false, 'reason', 'signed')

    expect(post).toHaveBeenCalledWith('/user/withdraw-ban', {
      uid: 'u-1',
      isWithdrawBan: false,
      reason: 'reason',
      actionMfaToken: 'signed',
    })
  })

  it('HTTP 200 дотор алдааны code ирвэл амжилттай гэж үзэхгүй', async () => {
    post.mockResolvedValueOnce({
      data: { code: 4, msg: '2FA verification required' },
    })

    await expect(
      userSecurityRepository.tradeBan('u-1', true, 'reason', 'signed'),
    ).rejects.toMatchObject({ kind: 'api', code: 4 })
  })
})
