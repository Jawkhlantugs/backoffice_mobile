import { useLocalSearchParams, useRouter } from 'expo-router'
import { ScrollView } from 'react-native'

import {
  AppCard,
  AppHeader,
  AppText,
  InfoRow,
  Screen,
  StateView,
} from '@/components'
import type { PushNotificationDetail } from '@/data/push-notification/push-notification-model'
import { usePushNotification } from '@/hooks/use-push-notifications'
import { formatDate } from '@/lib/date'
import { messages } from '@/lib/messages'

import { PushNotificationDecisionActions } from './push-notification-decision-actions'
import { PushNotificationStatusPill } from './push-notification-status-pill'
import { pushTargetLabel } from './push-target-label'

/** CSV кампанит ажил мянган имэйлтэй байж болно — бүгдийг зурахгүй. */
const MAX_SHOWN_RECIPIENTS = 20

const text = messages.pushNotifications

function audienceLabel(item: PushNotificationDetail): string {
  return item.isBroadcast
    ? text.form.broadcast
    : `${item.recipients.length} ${text.form.emailsCount}`
}

export function PushNotificationDetailScreen() {
  const router = useRouter()
  const { pid } = useLocalSearchParams<{ pid: string }>()
  const query = usePushNotification(pid ?? '')

  const item = query.data
  const hiddenCount = (item?.recipients.length ?? 0) - MAX_SHOWN_RECIPIENTS

  return (
    <Screen>
      <AppHeader
        title={text.detail.title}
        leading={{
          icon: 'back',
          label: messages.nav.back,
          onPress: () => router.back(),
        }}
        right={
          item ? <PushNotificationStatusPill status={item.status} /> : undefined
        }
      />

      <ScrollView contentContainerClassName="gap-4 pb-8">
        <StateView
          loading={query.isPending}
          error={query.error}
          onRetry={() => query.refetch()}
        >
          {item ? (
            <>
              <AppCard className="gap-2">
                <AppText variant="title">{item.title}</AppText>
                <AppText variant="label">{text.detail.pushText}</AppText>
                <AppText variant="body">{item.message}</AppText>
              </AppCard>

              {item.content ? (
                <AppCard className="gap-2">
                  <AppText variant="label">{text.detail.content}</AppText>
                  <AppText variant="body">{item.content}</AppText>
                </AppCard>
              ) : null}

              <AppCard className="gap-3">
                <InfoRow
                  label={text.detail.recipients}
                  value={audienceLabel(item)}
                />
                <InfoRow
                  label={text.detail.target}
                  value={pushTargetLabel(item.target)}
                />
                <InfoRow
                  label={text.detail.createdBy}
                  value={item.createdUser ?? '-'}
                />
                <InfoRow
                  label={text.detail.createdAt}
                  value={formatDate(item.createTime)}
                />
                {item.approvedUser ? (
                  <>
                    <InfoRow
                      label={text.detail.decidedBy}
                      value={item.approvedUser}
                    />
                    <InfoRow
                      label={text.detail.decidedAt}
                      value={formatDate(item.updateTime)}
                    />
                  </>
                ) : null}
              </AppCard>

              {item.recipients.length > 0 ? (
                <AppCard className="gap-2">
                  <AppText variant="label">{text.detail.recipients}</AppText>
                  {item.recipients
                    .slice(0, MAX_SHOWN_RECIPIENTS)
                    .map((email, index) => (
                      <AppText key={`${email}-${index}`} variant="body">
                        {email}
                      </AppText>
                    ))}
                  {hiddenCount > 0 ? (
                    <AppText variant="caption">
                      {`+${hiddenCount} ${text.detail.more}`}
                    </AppText>
                  ) : null}
                </AppCard>
              ) : null}

              <PushNotificationDecisionActions
                item={item}
                audience={audienceLabel(item)}
              />
            </>
          ) : null}
        </StateView>
      </ScrollView>
    </Screen>
  )
}
