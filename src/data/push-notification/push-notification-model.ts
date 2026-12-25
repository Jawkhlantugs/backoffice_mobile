/** `push-notification.types.ts`-ийн `PushNotification`. */
export const PUSH_NOTIFICATION_STATUSES = [
  'PENDING',
  'PROCESSING',
  'DONE',
  'REJECTED',
] as const
export type PushNotificationStatus = (typeof PUSH_NOTIFICATION_STATUSES)[number]

/** `PROCESSING` = зөвшөөрөх (илгээж эхэлнэ), `REJECTED` = татгалзах. */
export type PushNotificationDecision = Extract<
  PushNotificationStatus,
  'PROCESSING' | 'REJECTED'
>

export type PushNotification = {
  pid: string
  title: string
  message: string
  status: PushNotificationStatus
  isBroadcast: boolean
  createTime?: number
  updateTime?: number
  viewsCount?: number
  /** Имэйл (эсвэл uid) — харуулах шошго. */
  createdUser?: string
  approvedUser?: string
}

export type PushNotificationDetail = PushNotification & {
  /** Апп доторх жагсаалтад харагдах дэлгэрэнгүй — HTML-ээс цэвэрлэсэн. */
  content?: string
  /** Дарахад нээх дэлгэцийн түлхүүр. Байхгүй бол аппын нүүр. */
  target?: string
  /** Broadcast үед хоосон. */
  recipients: string[]
}

export type NewPushNotification = {
  title: string
  message: string
  isBroadcast: boolean
  /** `isBroadcast=false` үед 1-20 имэйл — CSV оруулах боломжгүй тул хязгаарласан. */
  emails: string[]
}
