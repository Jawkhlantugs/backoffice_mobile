import { useLocalSearchParams, useRouter } from 'expo-router'
import { ScrollView } from 'react-native'

import { AppHeader, Screen, StateView } from '@/components'
import { useUserTakeAction } from '@/hooks/use-take-actions'
import { messages } from '@/lib/messages'

import { UserResponseCard } from './user-response-card'

/** Push (`TAKE_ACTION_SUBMITTED`)-аас нээгддэг нэг хариу. */
export function UserTakeActionDetailScreen() {
  const router = useRouter()
  const { uTakeId } = useLocalSearchParams<{ uTakeId: string }>()
  const query = useUserTakeAction(uTakeId)

  return (
    <Screen edges={['top']}>
      <AppHeader
        title={messages.takeAction.responseTitle}
        leading={{
          icon: 'back',
          label: messages.nav.back,
          // Push-аас хүйтэн эхэлбэл буцах түүх байхгүй.
          onPress: () =>
            router.canGoBack() ? router.back() : router.replace('/take-action'),
        }}
        actions={[
          {
            icon: 'refresh',
            label: messages.common.refresh,
            onPress: () => query.refetch(),
          },
        ]}
      />

      <StateView
        loading={query.isPending}
        error={query.error}
        onRetry={() => query.refetch()}
      >
        {query.data ? (
          <ScrollView
            contentContainerClassName="pb-8"
            showsVerticalScrollIndicator={false}
          >
            <UserResponseCard response={query.data} initiallyExpanded />
          </ScrollView>
        ) : null}
      </StateView>
    </Screen>
  )
}
