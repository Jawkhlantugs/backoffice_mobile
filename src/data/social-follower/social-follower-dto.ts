import {
  SOCIAL_ACCOUNT_STATUSES,
  type SocialAccount,
  type SocialAccountStatus,
} from './social-follower-model'

export type SocialAccountDto = {
  userId?: string
  provider?: string
  providerUserId?: string
  status?: string
  createdAt?: number
  updatedAt?: number
  email?: string
  firstName?: string
  lastName?: string
  subAccountId?: string
  oauthData?: Record<string, unknown>
}

export type FollowersUploadDto = {
  fkey?: 'FACEBOOK' | 'INSTAGRAM'
  fileUrl?: string
  status?: string
}

function oauthString(
  oauth: Record<string, unknown> | undefined,
  key: string,
): string | undefined {
  const value = oauth?.[key]
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

/** Вэб төлөвгүй мөрийг PENDING гэж үздэг (`resolveStatus`). */
function toStatus(status: string | undefined): SocialAccountStatus {
  return SOCIAL_ACCOUNT_STATUSES.find((value) => value === status) ?? 'PENDING'
}

export function toSocialAccount(dto: SocialAccountDto): SocialAccount {
  const providerUserId = dto.providerUserId ?? ''
  const fullName = [dto.firstName?.trim(), dto.lastName?.trim()]
    .filter(Boolean)
    .join(' ')
  return {
    userId: dto.userId ?? '',
    provider: dto.provider ?? '',
    providerUserId,
    status: toStatus(dto.status),
    name: oauthString(dto.oauthData, 'name') || fullName || undefined,
    pictureUrl:
      oauthString(dto.oauthData, 'pictureUrl') ||
      oauthString(dto.oauthData, 'photo_url'),
    handle: oauthString(dto.oauthData, 'username') || providerUserId,
    email: dto.email || undefined,
    updatedAt: dto.updatedAt,
  }
}
