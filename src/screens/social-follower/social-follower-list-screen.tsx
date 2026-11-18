import { useState } from 'react'

import {
  PagedListScreen,
  type HeaderAction,
  type RecordAction,
  type RecordView,
} from '@/components'
import { toast } from '@/core/ui/toast-store'
import {
  SOCIAL_ACCOUNT_STATUSES,
  type SocialAccount,
  type SocialFollowerPlatform,
} from '@/data/social-follower/social-follower-model'
import {
  useSocialFollowers,
  useUpdateSocialAccountStatus,
  useUploadFollowers,
} from '@/hooks/use-social-followers'
import { formatDate } from '@/lib/date'
import { messages } from '@/lib/messages'

import { socialAccountStatus } from './social-account-status'

const text = messages.socialFollowers
const f = text.fields

/**
 * Вэбийн `social-followers-page.tsx` — гурван платформ нэг дэлгэц. Төлөв ба
 * CSV upload нь зөвхөн Facebook / Instagram-д (вэбийн `showStatus`, `enableUpload`).
 */
export function SocialFollowerListScreen({
  platform,
}: {
  platform: SocialFollowerPlatform
}) {
  const reviewable = platform !== 'telegram'
  const [search, setSearch] = useState('')
  const list = useSocialFollowers(platform, search)
  // Hook-ийг нөхцөлгүй дуудах ёстой; Telegram дээр эдгээр нь хэзээ ч ажиллахгүй.
  const updateStatus = useUpdateSocialAccountStatus(
    reviewable ? platform : 'facebook',
  )
  const upload = useUploadFollowers(reviewable ? platform : 'facebook')

  // Facebook нэр, бусад нь handle/username — вэбийн баганатай ижил.
  const identityLabel =
    platform === 'facebook'
      ? f.name
      : platform === 'instagram'
        ? f.username
        : f.handle
  // Хүснэгт: хэрэглэгч (sticky) → имэйл → төлөв. Бусад талбар картад л.
  const columns = [f.email, ...(reviewable ? ['status'] : [])]

  function statusActions(item: SocialAccount): RecordAction[] {
    return SOCIAL_ACCOUNT_STATUSES.map((status) => ({
      key: status,
      label: text.setStatus[status],
      destructive: status === 'REJECT',
      hidden: item.status === status,
      confirm: {
        title: text.statusTitle,
        description: [
          `${item.userId} → ${socialAccountStatus(status).label}`,
          status === 'SUCCESS' ? text.successHint : undefined,
        ]
          .filter(Boolean)
          .join('\n'),
        confirmLabel: text.setStatus[status],
      },
      run: () => updateStatus.mutateAsync({ userId: item.userId, status }),
    }))
  }

  function toRecord(item: SocialAccount): RecordView {
    const identity = platform === 'facebook' ? item.name : item.handle
    return {
      title: identity ?? item.providerUserId,
      titleCopyable: true,
      pinTitle: false,
      // Вэб зөвхөн Facebook-д зураг харуулдаг (`columns.tsx`).
      avatar:
        platform === 'facebook' ? { imageUrl: item.pictureUrl } : undefined,
      status: reviewable ? socialAccountStatus(item.status) : undefined,
      fields: [
        { label: identityLabel, value: identity, copyable: true },
        {
          label: f.providerUserId,
          value: item.providerUserId,
          copyable: true,
        },
        { label: f.email, value: item.email, copyable: true },
        { label: f.updatedAt, value: formatDate(item.updatedAt) },
      ],
      details: [{ label: f.userId, value: item.userId, copyable: true }],
      columns,
      actions: reviewable ? statusActions(item) : undefined,
    }
  }

  async function uploadCsv() {
    if (upload.isPending) {
      toast.info(text.uploading)
      return
    }
    const result = await upload.mutateAsync().catch(() => null)
    if (!result) return
    toast.success(result.completed ? text.uploadCompleted : text.uploadQueued)
  }

  const headerActions: HeaderAction[] = reviewable
    ? [{ icon: 'upload', label: text.upload, onPress: () => void uploadCsv() }]
    : []

  return (
    <PagedListScreen
      title={text[platform].title}
      subtitle={text[platform].subtitle}
      list={list}
      keyExtractor={(item) => item.providerUserId}
      emptyIcon="users"
      search={{
        value: search,
        onChange: setSearch,
        placeholder: text.searchPlaceholder,
      }}
      headerActions={headerActions}
      tableLabels={{ title: f.user }}
      record={toRecord}
    />
  )
}
