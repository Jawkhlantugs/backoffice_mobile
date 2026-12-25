import { useState } from 'react'
import { View } from 'react-native'

import { AppButton, AppText, ConfirmSheet } from '@/components'
import { canApprovePushNotification } from '@/core/session/privileges'
import { useSessionStore } from '@/core/session/session-store'
import { toast } from '@/core/ui/toast-store'
import type {
  PushNotificationDecision,
  PushNotificationDetail,
} from '@/data/push-notification/push-notification-model'
import {
  useApprovePushNotification,
  useRejectPushNotification,
} from '@/hooks/use-push-notifications'
import { messages } from '@/lib/messages'

import { PushNotificationApproveSheet } from './push-notification-approve-sheet'

const text = messages.pushNotifications

export function PushNotificationDecisionActions({
  item,
  audience,
}: {
  item: PushNotificationDetail
  audience: string
}) {
  const canApprove = canApprovePushNotification(
    useSessionStore((store) => store.user),
  )
  const approve = useApprovePushNotification()
  const reject = useRejectPushNotification()
  const [decision, setDecision] = useState<PushNotificationDecision | null>(
    null,
  )

  if (item.status !== 'PENDING') return null
  if (!canApprove) {
    return (
      <AppText variant="caption" className="text-center">
        {text.detail.notApprover}
      </AppText>
    )
  }

  const close = () => setDecision(null)
  const finish = () => {
    toast.success(messages.common.done)
    close()
  }

  return (
    <>
      <View className="gap-2">
        <AppButton
          label={text.approve}
          onPress={() => setDecision('PROCESSING')}
        />
        <AppButton
          label={text.reject}
          variant="secondary"
          onPress={() => setDecision('REJECTED')}
        />
      </View>

      <PushNotificationApproveSheet
        visible={decision === 'PROCESSING'}
        title={item.title}
        audience={audience}
        onCancel={close}
        onConfirm={async (code) => {
          await approve.mutateAsync({ pid: item.pid, code })
          finish()
        }}
      />

      <ConfirmSheet
        visible={decision === 'REJECTED'}
        title={text.rejectTitle}
        description={`${item.title} · ${audience}`}
        confirmLabel={text.reject}
        destructive
        onCancel={close}
        onConfirm={async () => {
          await reject.mutateAsync(item.pid)
          finish()
        }}
      />
    </>
  )
}
