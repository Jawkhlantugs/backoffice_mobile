import { AppCard, AppText, CopyButton } from '@/components'
import { usePushStore } from '@/core/notifications/push-store'
import type { PushTokenResult } from '@/services/notifications/push-notification-service'
import { messages } from '@/lib/messages'

function statusText(token: Exclude<PushTokenResult, { kind: 'ready' }> | null) {
  if (!token) return messages.push.loading
  switch (token.kind) {
    case 'denied':
      return messages.push.denied
    case 'unsupported':
      return messages.push.unsupported
    case 'failed':
      return messages.push.failed
  }
}

/** Expo push token — гараар тест мэдэгдэл явуулахад хуулж авна. */
export function PushTokenCard() {
  const token = usePushStore((store) => store.token)

  if (token?.kind === 'ready') {
    return (
      <AppCard className="flex-row items-center gap-3">
        <AppText variant="caption" className="flex-1" selectable>
          {token.token}
        </AppText>
        <CopyButton value={token.token} />
      </AppCard>
    )
  }

  return (
    <AppCard>
      <AppText variant="caption">{statusText(token)}</AppText>
    </AppCard>
  )
}
