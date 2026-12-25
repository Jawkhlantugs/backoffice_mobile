import { useState } from 'react'
import { View } from 'react-native'

import {
  AppButton,
  AppText,
  BackofficeBottomSheet,
  InfoRow,
} from '@/components'
import { messages } from '@/lib/messages'
import { MfaCodePopup } from '@/screens/exchange-user/mfa-code-popup'

const text = messages.pushNotifications

/** Батлах → 2FA popup → илгээнэ. Алдаа гарвал popup нээлттэй үлдэнэ. */
export function PushNotificationApproveSheet({
  visible,
  title,
  audience,
  onConfirm,
  onCancel,
}: {
  visible: boolean
  title: string
  audience: string
  onConfirm: (code: string) => Promise<void>
  onCancel: () => void
}) {
  const [askingCode, setAskingCode] = useState(false)
  if (!visible && askingCode) setAskingCode(false)

  return (
    <BackofficeBottomSheet
      visible={visible}
      title={text.approveTitle}
      // Android-ийн буцах товч эхлээд дээд талын popup-ыг хаана.
      onClose={askingCode ? () => setAskingCode(false) : onCancel}
      overlay={
        askingCode ? (
          <MfaCodePopup
            description={text.detail.mfaDescription}
            onSubmit={onConfirm}
            onCancel={() => setAskingCode(false)}
          />
        ) : null
      }
    >
      <View className="gap-2 rounded-lg bg-muted p-3">
        <InfoRow label={text.form.title} value={title} />
        <InfoRow label={text.detail.recipients} value={audience} />
      </View>
      <AppText variant="body" className="text-muted-foreground">
        {text.detail.approveWarning}
      </AppText>

      <View className="gap-2">
        <AppButton label={text.approve} onPress={() => setAskingCode(true)} />
        <AppButton
          label={messages.common.cancel}
          variant="ghost"
          onPress={onCancel}
        />
      </View>
    </BackofficeBottomSheet>
  )
}
