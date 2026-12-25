import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { actionMfaRepository } from '@/data/auth/action-mfa-repository'
import { pushNotificationRepository } from '@/data/push-notification/push-notification-repository'
import type { NewPushNotification } from '@/data/push-notification/push-notification-model'

const QUERY_KEY = ['push-notifications'] as const

export function usePushNotifications() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => pushNotificationRepository.list(),
  })
}

export function useCreatePushNotification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: NewPushNotification) =>
      pushNotificationRepository.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
  })
}

export function usePushNotification(pid: string) {
  return useQuery({
    queryKey: [...QUERY_KEY, 'detail', pid],
    queryFn: () => pushNotificationRepository.byId(pid),
    enabled: pid.length > 0,
  })
}

function useDecide<TInput>(mutationFn: (input: TInput) => Promise<unknown>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    // Өөр админ түрүүлж шийдсэн бол алдаа ирдэг — тэр үед ч төлөвөө шинэчилнэ.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
  })
}

/** Зөвшөөрмөгц бүх хүлээн авагчид очно — 2FA кодоор баталгаажуулна. */
export function useApprovePushNotification() {
  return useDecide(async ({ pid, code }: { pid: string; code: string }) => {
    const token = await actionMfaRepository.verify(
      code,
      'push-notification-approve',
    )
    return pushNotificationRepository.updateStatus(pid, 'PROCESSING', token)
  })
}

export function useRejectPushNotification() {
  return useDecide((pid: string) =>
    pushNotificationRepository.updateStatus(pid, 'REJECTED'),
  )
}
