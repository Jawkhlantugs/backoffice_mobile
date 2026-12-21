import { clients } from '@/core/network/clients'

import { bankExchangeBankTxnRepository } from '../bank-exchange-bank-txn-repository'

jest.mock('@/core/network/clients', () => ({
  clients: { backoffice: {}, finance: { get: jest.fn(), post: jest.fn() } },
}))

const get = jest.mocked(clients.finance.get)
const post = jest.mocked(clients.finance.post)

describe('гараар буцаах', () => {
  it('IBAN-аар данс эзэмшигчийн нэрийг авна', async () => {
    get.mockResolvedValueOnce({
      data: { code: 0, data: { name: 'BAT', iban: 'MN1' } },
    })

    await expect(
      bankExchangeBankTxnRepository.accountName('MN1'),
    ).resolves.toBe('BAT')
    expect(get).toHaveBeenCalledWith('/bank-transaction/account-name', {
      params: { iban: 'MN1' },
    })
  })

  it('нэр хоосон ирвэл олдоогүй гэж үзнэ', async () => {
    get.mockResolvedValueOnce({ data: { code: 0, data: { name: '' } } })

    await expect(
      bankExchangeBankTxnRepository.accountName('MN1'),
    ).resolves.toBeNull()
  })

  it('HTTP 200 дотор алдааны code ирвэл буцаалт амжилтгүй', async () => {
    post.mockResolvedValueOnce({ data: { code: 5, msg: 'failed' } })

    await expect(
      bankExchangeBankTxnRepository.refund('t-1', 'MN1'),
    ).rejects.toMatchObject({ kind: 'api', code: 5 })
  })

  it('HTTP 200 дотор алдааны code ирвэл шийдсэн гэж үзэхгүй', async () => {
    post.mockResolvedValueOnce({ data: { code: 5, msg: 'failed' } })

    await expect(
      bankExchangeBankTxnRepository.solve('t-1', 'reason'),
    ).rejects.toMatchObject({ kind: 'api', code: 5 })
  })
})
