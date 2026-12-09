import { clients } from '@/core/network/clients'
import { toUserBankWallet } from '@/data/bank-account/bank-account-dto'
import {
  verifiedBankWallets,
  type UserBankWallet,
} from '@/data/bank-account/bank-account-model'
import { fetchList } from '@/data/shared/fetch-list'

/**
 * Endpoint: `users.service.ts`-ийн `getUserBankAccounts` — вэбийн
 * "Bank Information" таб. `export: true` бүх дансыг нэг дор буцаана.
 */
export const userBankAccountRepository = {
  async verified(uid: string): Promise<UserBankWallet[]> {
    const page = await fetchList(
      clients.backoffice,
      `/users/${encodeURIComponent(uid)}/bank-accounts/list`,
      { current: 1, export: true, userId: uid },
      toUserBankWallet,
    )
    return verifiedBankWallets(page.items)
  },
}
