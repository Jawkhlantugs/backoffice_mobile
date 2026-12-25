import { useRouter } from 'expo-router'
import { FlatList, View } from 'react-native'

import { AppButton, AppHeader, Screen, StateView } from '@/components'
import { useDrawerToggle } from '@/core/navigation/use-drawer-toggle'
import { usePushNotifications } from '@/hooks/use-push-notifications'
import { usePullRefresh } from '@/hooks/use-pull-refresh'
import { messages } from '@/lib/messages'

import { PushNotificationCard } from './push-notification-card'

export function PushNotificationListScreen() {
  const router = useRouter()
  const openDrawer = useDrawerToggle()

  const query = usePushNotifications()
  const refresh = usePullRefresh(() => query.refetch())

  const items = query.data?.items ?? []

  return (
    <Screen edges={['top']}>
      <AppHeader
        title={messages.pushNotifications.title}
        subtitle={messages.pushNotifications.subtitle}
        leading={
          openDrawer
            ? {
                icon: 'menu',
                label: messages.nav.openMenu,
                onPress: openDrawer,
              }
            : {
                icon: 'back',
                label: messages.nav.back,
                onPress: () => router.back(),
              }
        }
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
        isEmpty={items.length === 0}
        emptyIcon="push"
        emptyLabel={messages.pushNotifications.empty}
        onRetry={() => query.refetch()}
      >
        <FlatList
          data={items}
          keyExtractor={(item) => item.pid}
          contentContainerClassName="gap-3 pb-28"
          showsVerticalScrollIndicator={false}
          refreshing={refresh.refreshing}
          onRefresh={refresh.onRefresh}
          renderItem={({ item }) => (
            <PushNotificationCard
              item={item}
              onPress={() =>
                router.push({
                  pathname: '/notifications/[pid]',
                  params: { pid: item.pid },
                })
              }
            />
          )}
        />
      </StateView>

      <View className="absolute inset-x-4 bottom-4">
        <AppButton
          label={messages.pushNotifications.newButton}
          icon="add"
          onPress={() => router.push('/notifications/new')}
        />
      </View>
    </Screen>
  )
}
