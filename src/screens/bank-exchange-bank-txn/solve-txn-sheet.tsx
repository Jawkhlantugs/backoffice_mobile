import { useState } from 'react'
import { View } from 'react-native'

import {
  AppButton,
  AppInput,
  AppText,
  BackofficeBottomSheet,
  type RecordActionSheetProps,
} from '@/components'
import { messages } from '@/lib/messages'

const text = messages.finance.markSolved

/** Вэбийн `Mark as Solved` цонх: шалтгаан бичсэний дараа л батлагдана. */
export function SolveTxnSheet({
  visible,
  account,
  onConfirm,
  onCancel,
}: RecordActionSheetProps & {
  /** Шийдэж буй гүйлгээний харьцсан данс. */
  account: string
}) {
  const [reason, setReason] = useState('')

  // Хаагдах үед л цэвэрлэнэ — алдаа гарвал бичсэн шалтгаан хэвээр үлдэнэ.
  const [wasVisible, setWasVisible] = useState(visible)
  if (visible !== wasVisible) {
    setWasVisible(visible)
    if (!visible) setReason('')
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
        label={text.reason}
        placeholder={text.reasonPlaceholder}
        value={reason}
        onChangeText={setReason}
        returnKeyType="done"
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
            variant="success"
            disabled={reason.trim().length === 0}
            onPress={() => onConfirm(reason.trim())}
          />
        </View>
      </View>
    </BackofficeBottomSheet>
  )
}
