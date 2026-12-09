import { verifiedBankWallets, type UserBankWallet } from '../bank-account-model'

function wallet(id: string, status?: string): UserBankWallet {
  return { id, status, createdAt: '2026-01-01' }
}

describe('verifiedBankWallets', () => {
  it('зөвхөн verified статустай дансыг үлдээнэ', () => {
    const result = verifiedBankWallets([
      wallet('a', 'verified'),
      wallet('b', 'pending_verification'),
      wallet('c'),
      wallet('d', 'rejected'),
    ])

    expect(result.map((item) => item.id)).toEqual(['a'])
  })
})
