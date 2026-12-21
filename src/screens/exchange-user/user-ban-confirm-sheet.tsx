import { useRef, useState } from 'react'
import { ScrollView, View } from 'react-native'

import {
  AppButton,
  AppInput,
  AppText,
  BackofficeBottomSheet,
} from '@/components'
import { useSessionStore } from '@/core/session/session-store'
import { banReasonPrefix, type BanKind } from '@/data/exchange-user/user-ban'
import { messages } from '@/lib/messages'

import { MfaCodePopup } from './mfa-code-popup'
import { UserBanLiftWarning } from './user-ban-lift-warning'

const text = messages.users.ban

export type BanChange = { kind: BanKind; freeze: boolean }

/** Вэбийн `BanConfirmDialog`: шалтгаан → Батлах → 2FA popup → илгээнэ. */
export function UserBanConfirmSheet({
  change,
  email,
  onConfirm,
  onCancel,
}: {
  change: BanChange | null
  email: string
  onConfirm: (input: { reason: string; code: string }) => Promise<void>
  onCancel: () => void
}) {
  const adminEmail = useSessionStore((store) => store.user?.email)
  const scroll = useRef<ScrollView>(null)
  const [reason, setReason] = useState('')
  const [askingCode, setAskingCode] = useState(false)

  // Хаагдах хөдөлгөөний үед гарчиг хоосрохгүйн тулд сүүлийн утгыг барина.
  const [shown, setShown] = useState(change)
  if (change !== null && change !== shown) {
    setShown(change)
    setReason('')
    setAskingCode(false)
  }

  const ready = reason.trim().length > 0

  return (
    <BackofficeBottomSheet
      visible={change !== null}
      title={
        shown
          ? `${text[shown.kind]}: ${shown.freeze ? text.freezeTitle : text.openTitle}`
          : undefined
      }
      // Android-ийн буцах товч эхлээд дээд талын popup-ыг хаана.
      onClose={askingCode ? () => setAskingCode(false) : onCancel}
      overlay={
        change && askingCode ? (
          <MfaCodePopup
            description={text.mfaDescription[change.kind]}
            onSubmit={(code) => onConfirm({ reason: reason.trim(), code })}
            onCancel={() => setAskingCode(false)}
          />
        ) : null
      }
    >
      <ScrollView
        ref={scroll}
        className="shrink"
        contentContainerClassName="gap-3"
        keyboardShouldPersistTaps="handled"
        // Жижиг дэлгэцэнд keyboard нээгдэхэд шалтгааны талбар далд үлдэхгүй.
        onLayout={() => scroll.current?.scrollToEnd({ animated: true })}
      >
        <AppText variant="body" className="text-muted-foreground">
          {email}
        </AppText>

        {shown?.kind === 'withdraw' && !shown.freeze ? (
          <UserBanLiftWarning />
        ) : null}

        <View className="gap-1.5">
          <View className="flex-row items-center gap-2">
            <AppText variant="label">{`${text.reason} *`}</AppText>
            <AppText
              variant="caption"
              className="flex-1 text-right"
              numberOfLines={1}
              ellipsizeMode="middle"
            >
              {banReasonPrefix(adminEmail)}
            </AppText>
          </View>
          <AppInput
            accessibilityLabel={text.reason}
            placeholder={text.reasonPlaceholder}
            value={reason}
            onChangeText={setReason}
            returnKeyType="done"
          />
        </View>
      </ScrollView>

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
            label={messages.common.confirm}
            variant={shown?.freeze ? 'destructive' : 'primary'}
            disabled={!ready}
            onPress={() => setAskingCode(true)}
          />
        </View>
      </View>
    </BackofficeBottomSheet>
  )
}
