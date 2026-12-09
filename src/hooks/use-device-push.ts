import { useEffect, useRef } from 'react'
import { router, type Href } from 'expo-router'

import { usePushStore } from '@/core/notifications/push-store'
import { useSessionStore } from '@/core/session/session-store'
import { devicePushRepository } from '@/data/device-push/device-push-repository'
import { logger } from '@/lib/logger'
import { messages } from '@/lib/messages'
import { pushNotificationService } from '@/services/notifications/push-notification-service'

/**
 * Нэвтэрсний дараа Expo push token авна; мэдэгдэл дээр дарахад `event` + `refId`-ийн
 * замаар очно (`push-route.ts`). Эрхийн шалгалтыг `RouteGuard` хийнэ.
 */
export function useDevicePush(): void {
  const status = useSessionStore((store) => store.status)
  const token = usePushStore((store) => store.token)
  const pendingRoute = usePushStore((store) => store.pendingRoute)

  useEffect(() => {
    let cancelled = false
    let stop: (() => void) | undefined
    pushNotificationService
      .listenOpens((route) => usePushStore.getState().open(route))
      .then((unsubscribe) => {
        if (cancelled) unsubscribe()
        else stop = unsubscribe
      })
      .catch((error: unknown) => logger.warn('Push сонсож чадсангүй', error))
    return () => {
      cancelled = true
      stop?.()
    }
  }, [])

  useEffect(() => {
    if (status !== 'signedIn' || token) return
    const { setToken } = usePushStore.getState()
    pushNotificationService
      .registerToken(messages.push.channelName)
      .then(setToken)
      .catch((error: unknown) => {
        logger.warn('Push token авч чадсангүй', error)
        setToken({ kind: 'failed' })
      })
  }, [status, token])

  // Token апп асах бүрд шинэчлэгдэж магадгүй, өөр админ нэвтэрч болно — тиймээс
  // админ бүрт нэг удаа backend-д явуулна. Түгжээ тайлахад дахин явуулахгүй.
  const userId = useSessionStore((store) => store.user?.id)
  const registeredFor = useRef<string | null>(null)
  useEffect(() => {
    if (status !== 'signedIn' || !userId || token?.kind !== 'ready') return
    const key = `${userId}:${token.token}`
    if (registeredFor.current === key) return
    registeredFor.current = key
    devicePushRepository.register(token.token).catch((error: unknown) => {
      registeredFor.current = null
      logger.warn('Push token-ыг backend-д хадгалж чадсангүй', error)
    })
  }, [status, userId, token])

  // `<Stack />` зөвхөн `signedIn` үед render хийгддэг — түүнээс өмнө очих газар алга.
  useEffect(() => {
    if (status !== 'signedIn' || !pendingRoute) return
    usePushStore.getState().clearRoute()
    // Зам нь мэдэгдлээс runtime-д ирдэг тул typed route биш; байхгүй зам бол not-found.
    router.push(pendingRoute as Href)
  }, [status, pendingRoute])
}
