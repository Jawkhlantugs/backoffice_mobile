import { useState } from 'react'
import { View } from 'react-native'

import {
  AppButton,
  AppInput,
  AppText,
  BackofficeBottomSheet,
  type RecordActionSheetProps,
} from '@/components'
import {
  IBAN_PREFIX,
  nextRefundIban,
} from '@/data/bank-exchange-bank-txn/refund-iban'
import { useBankAccountName } from '@/hooks/use-bank-exchange-bank-txn'
import { messages } from '@/lib/messages'

const text = messages.finance.manualRefund

/** Вэбийн `Manual Refund` цонх: дансны нэр олдсоны дараа л буцаана. */
export function ManualRefundSheet({
  visible,
  account,
  onConfirm,
  onCancel,
}: RecordActionSheetProps & {
  /** Буцааж буй гүйлгээний харьцсан данс. */
  account: string
}) {
  const [iban, setIban] = useState(IBAN_PREFIX)
  const { name, checking, notFound } = useBankAccountName(iban)

  // Хаагдах үед л цэвэрлэнэ — алдаа гарвал бичсэн IBAN хэвээр үлдэнэ.
  const [wasVisible, setWasVisible] = useState(visible)
  if (visible !== wasVisible) {
    setWasVisible(visible)
    if (!visible) setIban(IBAN_PREFIX)
  }

  return (
    <BackofficeBottomSheet
      visible={visible}
      title={text.title}
      onClose={onCancel}
    >
      <View className="gap-1">
        <AppText variant="body" className="text-muted-foreground">
          {text.description}
        </AppText>
        <AppText variant="caption">{account}</AppText>
      </View>

      <AppInput
        label={text.iban}
        placeholder={text.ibanPlaceholder}
        value={iban}
        onChangeText={(raw) =>
          setIban((current) => nextRefundIban(current, raw))
        }
        autoCapitalize="characters"
        autoCorrect={false}
        spellCheck={false}
        returnKeyType="done"
      />
      <AppInput
        label={text.accountName}
        value={checking ? text.checking : (name ?? '')}
        error={notFound ? text.notFound : undefined}
        editable={false}
        className="bg-muted"
      />

      <View className="flex-row gap-3">
        <View className="flex-1">
          <AppButton
            label={messages.common.cancel}
            variant="secondary"
            onPress={onCancel}
          />
        </View>
        <View className="flex-1">
          <AppButton
            label={text.confirm}
            variant="warning"
            disabled={!name}
            onPress={() => onConfirm(iban)}
          />
        </View>
      </View>
    </BackofficeBottomSheet>
  )
}
