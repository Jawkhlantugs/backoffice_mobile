import { create } from 'zustand'

import type { PushTokenResult } from '@/services/notifications/push-notification-service'

/** Зөвхөн санах ойд — token-ыг апп асах бүрд дахин авна (§1.4). */
type PushState = {
  token: PushTokenResult | null
  /** Түгжээтэй / нэвтрээгүй үед дарсан мэдэгдлийн зам — нээгдмэгц очно. */
  pendingRoute: string | null
  setToken: (token: PushTokenResult) => void
  open: (route: string) => void
  clearRoute: () => void
}

export const usePushStore = create<PushState>((set) => ({
  token: null,
  pendingRoute: null,
  setToken: (token) => set({ token }),
  open: (route) => set({ pendingRoute: route }),
  clearRoute: () => set({ pendingRoute: null }),
}))
