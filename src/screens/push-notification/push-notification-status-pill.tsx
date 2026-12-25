import { StatusPill } from '@/components'
import type { PushNotificationStatus } from '@/data/push-notification/push-notification-model'
import { messages } from '@/lib/messages'

const TONES = {
  PENDING: 'warning',
  PROCESSING: 'info',
  DONE: 'success',
  REJECTED: 'danger',
} as const

export function PushNotificationStatusPill({
  status,
}: {
  status: PushNotificationStatus
}) {
  return (
    <StatusPill
      label={messages.pushNotifications.statuses[status]}
      tone={TONES[status]}
    />
  )
}
