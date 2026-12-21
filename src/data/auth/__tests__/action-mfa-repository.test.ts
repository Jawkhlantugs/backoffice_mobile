import { clients } from '@/core/network/clients'

import { actionMfaRepository } from '../action-mfa-repository'

jest.mock('@/services/auth/cognito-auth-service', () => ({
  cognitoAuth: { accessToken: jest.fn().mockResolvedValue('access') },
}))
jest.mock('@/core/network/clients', () => ({
  clients: { backoffice: { post: jest.fn() } },
}))

const post = jest.mocked(clients.backoffice.post)

describe('actionMfaRepository.verify', () => {
  it('scope-той баталгаажуулж token буцаана', async () => {
    post.mockResolvedValueOnce({
      data: { message: 'ok', body: { token: 'signed', scope: 'withdraw-ban' } },
    })

    await expect(
      actionMfaRepository.verify('123456', 'withdraw-ban'),
    ).resolves.toBe('signed')
    expect(post).toHaveBeenCalledWith('/auth/action-mfa/verify', {
      code: '123456',
      accessToken: 'access',
      scope: 'withdraw-ban',
    })
  })

  it('token ирээгүй бол алдаа шиднэ', async () => {
    post.mockResolvedValueOnce({ data: { message: 'ok', body: {} } })

    await expect(
      actionMfaRepository.verify('123456', 'trade-ban'),
    ).rejects.toMatchObject({ kind: 'parse' })
  })
})
