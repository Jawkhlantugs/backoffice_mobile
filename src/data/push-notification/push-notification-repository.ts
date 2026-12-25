import { clients } from '@/core/network/clients'
import { unwrap, unwrapList, type ListPage } from '@/core/network/envelope'

import {
  toPushNotification,
  toPushNotificationDetail,
  type PushNotificationDetailDto,
  type PushNotificationDto,
} from './push-notification-dto'
import type {
  NewPushNotification,
  PushNotification,
  PushNotificationDecision,
  PushNotificationDetail,
} from './push-notification-model'

/** Endpoint: `push-notification.service.ts` — `{marketing}/push-notification*`. */
export const pushNotificationRepository = {
  async list(): Promise<ListPage<PushNotification>> {
    const response = await clients.marketing.post('/push-notification/list', {})
    const page = unwrapList<PushNotificationDto>(
      response.data,
      'push-notifications',
    )
    return { ...page, items: page.items.map(toPushNotification) }
  },

  async byId(pid: string): Promise<PushNotificationDetail> {
    const response = await clients.marketing.get(
      `/push-notification/${encodeURIComponent(pid)}`,
    )
    return toPushNotificationDetail(
      unwrap<PushNotificationDetailDto>(response.data),
    )
  },

  async create(input: NewPushNotification): Promise<PushNotification> {
    const response = await clients.marketing.post('/push-notification', {
      title: input.title,
      message: input.message,
      isBroadcast: input.isBroadcast,
      notifications: input.isBroadcast
        ? []
        : input.emails.map((email) => ({ email })),
    })
    return toPushNotification(unwrap<PushNotificationDto>(response.data))
  },

  /** ⚠️ `PROCESSING` нь `actionMfaToken`-гүй бол backend татгалзана. */
  async updateStatus(
    pid: string,
    status: PushNotificationDecision,
    actionMfaToken?: string,
  ): Promise<PushNotification> {
    const response = await clients.marketing.put(
      `/push-notification/${encodeURIComponent(pid)}/status`,
      { status, actionMfaToken },
    )
    return toPushNotification(unwrap<PushNotificationDto>(response.data))
  },
}
