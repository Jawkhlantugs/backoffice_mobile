import type { StatusTone } from '@/components'
import type { SocialAccountStatus } from '@/data/social-follower/social-follower-model'
import { messages } from '@/lib/messages'

const TONE: Record<SocialAccountStatus, StatusTone> = {
  PENDING: 'warning',
  SUCCESS: 'success',
  REJECT: 'danger',
}

export function socialAccountStatus(status: SocialAccountStatus): {
  label: string
  tone: StatusTone
} {
  return {
    label: messages.socialFollowers.statuses[status],
    tone: TONE[status],
  }
}
