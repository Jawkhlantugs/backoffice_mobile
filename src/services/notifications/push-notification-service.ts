import Constants from 'expo-constants'
import * as Device from 'expo-device'
import type { NotificationResponse } from 'expo-notifications'
import { Platform } from 'react-native'

export type PushTokenResult =
  | { kind: 'ready'; token: string }
  | { kind: 'denied' }
  /** Симулятор, эсвэл EAS projectId-гүй build. */
  | { kind: 'unsupported' }
  | { kind: 'failed' }

const ANDROID_CHANNEL_ID = 'default'

function easProjectId(): string | undefined {
  const fromConfig: unknown = Constants.expoConfig?.extra?.eas?.projectId
  return typeof fromConfig === 'string'
    ? fromConfig
    : Constants.easConfig?.projectId
}

/** Зөвхөн апп доторх зам (`/support/1`) — гадаад URL, `//host`-ийг нээхгүй. */
function routeOf(data: Record<string, unknown>): string | null {
  const url = data.url
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')
    ? url
    : null
}

/**
 * Expo push. Native модулийг хэрэглэх үед л ачаална — модуль суугаагүй хуучин
 * build дээр апп унахгүй (`clipboard.ts`-тэй ижил).
 */
export const pushNotificationService = {
  async registerToken(channelName: string): Promise<PushTokenResult> {
    const projectId = easProjectId()
    if (!Device.isDevice || !projectId) return { kind: 'unsupported' }

    const Notifications = await import('expo-notifications')
    if (Platform.OS === 'android') {
      // Android 13+ дээр channel-гүй бол зөвшөөрлийн асуулт гарахгүй.
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
        name: channelName,
        importance: Notifications.AndroidImportance.HIGH,
      })
    }

    const current = await Notifications.getPermissionsAsync()
    const permission = current.granted
      ? current
      : await Notifications.requestPermissionsAsync()
    if (!permission.granted) return { kind: 'denied' }

    const { data } = await Notifications.getExpoPushTokenAsync({ projectId })
    return { kind: 'ready', token: data }
  },

  /**
   * Мэдэгдэл дээр дарахад `data.url`-ийг `onOpen`-д өгнө. Апп хаалттай үед
   * дарсныг ч барина. Буцаах функц нь сонсохоо болино.
   */
  async listenOpens(onOpen: (route: string) => void): Promise<() => void> {
    const Notifications = await import('expo-notifications')
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    })

    // Cold start-ын хариу listener-ээр ч давтагдаж ирж болно — нэг мэдэгдлийг нэг л удаа.
    let handledId: string | null = null
    function handle(response: NotificationResponse) {
      const { identifier, content } = response.notification.request
      if (identifier === handledId) return
      if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER)
        return
      handledId = identifier
      const route = routeOf(content.data ?? {})
      if (route) onOpen(route)
    }

    const last = Notifications.getLastNotificationResponse()
    if (last) {
      handle(last)
      Notifications.clearLastNotificationResponse()
    }
    const subscription =
      Notifications.addNotificationResponseReceivedListener(handle)
    return () => subscription.remove()
  },
}
