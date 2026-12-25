import '@/theme/global.css'

import { Fragment, useEffect, useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { useDevicePush } from '@/hooks/use-device-push'
import { useMenuRefresh } from '@/hooks/use-menu-refresh'
import { configureAmplify } from '@/core/config/amplify'
import { useAttendanceDeviceStore } from '@/core/config/attendance-device-store'
import { useWorkScheduleStore } from '@/core/config/work-schedule-store'
import { assertEnvReady } from '@/core/config/env'
import { queryClient } from '@/core/query/query-client'
import { restoreSession } from '@/core/session/restore-session'
import { useAppLock } from '@/core/session/use-app-lock'
import { useSessionStore } from '@/core/session/session-store'
import { useThemeStore } from '@/theme/theme-preference'
import { useListViewStore } from '@/core/ui/list-view-store'
import { useFavoriteMenuStore } from '@/core/navigation/favorite-menu-store'
import { AppLoader, AppText, Screen, ToastHost } from '@/components'
import { messages, useLanguageStore } from '@/lib/messages'
import { useAppColors } from '@/theme/use-theme'

import { LockScreen } from '@/screens/lock-screen'
import { SessionRestoreErrorScreen } from '@/screens/session-restore-error-screen'
import { RouteGuard } from '@/screens/shell/route-guard'
import { SignInScreen } from '@/screens/sign-in-screen'

/**
 * Апп асах дараалал (docs/FLOWS.md §3):
 * 1. env шалгах → 2. Amplify тохируулах → 3. session сэргээх →
 * 4. түгжээ шийдэх → 5. route.
 */
export default function RootLayout() {
  const [fatal, setFatal] = useState<string | null>(null)
  const [restoreError, setRestoreError] = useState<unknown>(null)
  const status = useSessionStore((state) => state.status)
  const { scheme } = useAppColors()
  const restoreTheme = useThemeStore((store) => store.restore)
  const language = useLanguageStore((store) => store.language)
  const restoreLanguage = useLanguageStore((store) => store.restore)
  const restoreListView = useListViewStore((store) => store.restore)
  const restoreFavoriteMenus = useFavoriteMenuStore((store) => store.restore)
  const restoreWorkSchedule = useWorkScheduleStore((store) => store.restore)
  const restoreAttendanceDevice = useAttendanceDeviceStore(
    (store) => store.restore,
  )

  useAppLock()
  useMenuRefresh()
  useDevicePush()

  useEffect(() => {
    async function boot() {
      // Theme, хэлийг хамгийн түрүүнд — эс бөгөөс анхны кадр өөр өнгө, хэлээр
      // анивчина.
      await Promise.all([
        restoreTheme(),
        restoreLanguage(),
        restoreListView(),
        restoreFavoriteMenus(),
        restoreAttendanceDevice(),
        restoreWorkSchedule(),
      ])

      try {
        assertEnvReady()
        configureAmplify()
      } catch (error) {
        setFatal(error instanceof Error ? error.message : String(error))
        return
      }

      setRestoreError(await restoreSession())
    }

    void boot()
  }, [
    restoreAttendanceDevice,
    restoreFavoriteMenus,
    restoreLanguage,
    restoreListView,
    restoreTheme,
    restoreWorkSchedule,
  ])

  async function retryRestore() {
    setRestoreError(await restoreSession())
  }

  if (fatal) {
    return (
      <SafeAreaProvider>
        <Screen className="items-center justify-center">
          <AppText variant="title" className="text-destructive">
            {messages.common.configError}
          </AppText>
          <AppText variant="body" className="mt-2 text-center">
            {fatal}
          </AppText>
        </Screen>
      </SafeAreaProvider>
    )
  }

  return (
    <GestureHandlerRootView className="flex-1">
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          {/* Хэл солигдоход бүх дэлгэцийг шинээр mount хийнэ — React Compiler
              memo хийсэн текст хуучин хэлээр үлдэхгүй. */}
          <Fragment key={language}>
            {status === 'loading' && restoreError ? (
              <SessionRestoreErrorScreen
                error={restoreError}
                onRetry={retryRestore}
              />
            ) : status === 'loading' ? (
              <Screen className="justify-center">
                <AppLoader />
              </Screen>
            ) : status === 'locked' ? (
              <LockScreen />
            ) : status === 'signedOut' ? (
              <SignInScreen />
            ) : (
              <Stack
                screenOptions={{ headerShown: false }}
                screenLayout={({ route, children }) => (
                  <RouteGuard routeName={route.name}>{children}</RouteGuard>
                )}
              />
            )}
          </Fragment>
          <ToastHost />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
