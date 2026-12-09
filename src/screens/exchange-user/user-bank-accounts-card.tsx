import { View } from 'react-native'

import {
  AppCard,
  AppText,
  CopyButton,
  SectionHeader,
  StateView,
} from '@/components'
import type { UserBankWallet } from '@/data/bank-account/bank-account-model'
import { useUserBankAccounts } from '@/hooks/use-exchange-users'
import { formatDate } from '@/lib/date'
import { messages } from '@/lib/messages'

const text = messages.users.bank

type Row = { label: string; value?: string; copyable?: boolean }

/** Вэбийн "Bank Information" таб — дансны дугаар, IBAN-г хуулж болно. */
function rowsOf(account: UserBankWallet): Row[] {
  return [
    { label: text.bank, value: account.bankName },
    { label: text.accountName, value: account.accountName },
    { label: text.accountNumber, value: account.accountNumber, copyable: true },
    { label: text.iban, value: account.iban, copyable: true },
    { label: text.walletCode, value: account.walletCode, copyable: true },
    {
      label: text.verifiedAt,
      value: account.verifiedAt ? formatDate(account.verifiedAt) : undefined,
    },
  ]
}

/** Зөвхөн `verified` статустай данс — буцаалт, зарлага эдгээр рүү л явна. */
export function UserBankAccountsCard({ uid }: { uid: string }) {
  const query = useUserBankAccounts(uid)
  const accounts = query.data ?? []

  return (
    <View className="gap-2">
      <SectionHeader title={text.title} />
      <StateView
        loading={query.isPending}
        error={query.error}
        isEmpty={accounts.length === 0}
        emptyIcon="bank"
        emptyLabel={text.empty}
        onRetry={() => query.refetch()}
      >
        <View className="gap-3">
          {accounts.map((account) => (
            <AppCard key={account.id} className="gap-3">
              {rowsOf(account).map((row) => (
                <View
                  key={row.label}
                  className="flex-row items-center justify-between gap-3"
                >
                  <AppText variant="label">{row.label}</AppText>
                  <View className="flex-1 flex-row items-center justify-end gap-1">
                    <AppText variant="body" className="shrink text-right">
                      {row.value || '-'}
                    </AppText>
                    {row.copyable && row.value ? (
                      <CopyButton value={row.value} />
                    ) : null}
                  </View>
                </View>
              ))}
            </AppCard>
          ))}
        </View>
      </StateView>
    </View>
  )
}
