/** Вэбийн `security.types.ts` — `SocialProvider`-ийн follower хуудастай гурав. */
export type SocialFollowerPlatform = 'telegram' | 'facebook' | 'instagram'

/** Зөвхөн Facebook / Instagram-д админ төлөв өөрчилнө. */
export const SOCIAL_ACCOUNT_STATUSES = ['PENDING', 'SUCCESS', 'REJECT'] as const
export type SocialAccountStatus = (typeof SOCIAL_ACCOUNT_STATUSES)[number]

export type SocialAccount = {
  userId: string
  provider: string
  providerUserId: string
  status: SocialAccountStatus
  /** Facebook oauth `name`, эсвэл хэрэглэгчийн овог нэр. */
  name?: string
  /** Facebook профайлын зураг (oauth `pictureUrl` / `photo_url`). */
  pictureUrl?: string
  /** Oauth `username`, байхгүй бол provider user ID. */
  handle: string
  email?: string
  updatedAt?: number
}

export type FollowersUploadResult = { completed: boolean }

/** Сонгосон CSV — multipart upload-д хэрэгтэй гурван утга. */
export type PickedFile = { uri: string; name: string; mimeType: string }
