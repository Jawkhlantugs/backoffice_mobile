import { clients } from '@/core/network/clients'
import { unwrap, type CursorParams } from '@/core/network/envelope'
import { fetchCursorList } from '@/data/shared/fetch-cursor-list'

import { toSocialAccount, type FollowersUploadDto } from './social-follower-dto'
import type {
  FollowersUploadResult,
  PickedFile,
  SocialAccountStatus,
  SocialFollowerPlatform,
} from './social-follower-model'

type UploadPlatform = Exclude<SocialFollowerPlatform, 'telegram'>

/**
 * Endpoint: `reward-hub.service.ts` (`social-accounts/*`) ба
 * `security.service.ts` (`*-followers/upload`). Хайлт нь provider user ID.
 */
export const socialFollowerRepository = {
  list: (params: CursorParams & { provider: SocialFollowerPlatform }) =>
    fetchCursorList(
      clients.rewardHub,
      '/reward-hub/social-accounts/list',
      params,
      { provider: params.provider, limit: params.limit, query: params.query },
      toSocialAccount,
    ),

  /** SUCCESS нь button game-ийн оролдлогыг нэг л удаа олгоно (backend). */
  async updateStatus(vars: {
    userId: string
    provider: UploadPlatform
    status: SocialAccountStatus
  }): Promise<void> {
    await clients.rewardHub.post('/reward-hub/social-accounts/status', vars)
  },

  async uploadFollowers(
    provider: UploadPlatform,
    file: PickedFile,
  ): Promise<FollowersUploadResult> {
    const form = new FormData()
    // RN-ийн FormData нь `{uri, name, type}` объектыг файл гэж уншдаг.
    form.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType,
    } as never)
    const response = await clients.security.post(
      `/${provider}-followers/upload`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    )
    const data = unwrap<FollowersUploadDto | null>(response.data)
    return { completed: data?.status === 'COMPLETED' }
  },
}
