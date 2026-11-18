import { useMutation, useQueryClient } from '@tanstack/react-query'

import type {
  SocialAccountStatus,
  SocialFollowerPlatform,
} from '@/data/social-follower/social-follower-model'
import { socialFollowerRepository } from '@/data/social-follower/social-follower-repository'
import { pickCsv } from '@/services/media/document-picker-service'

import { useCursorList } from './use-cursor-list'
import { useInvalidatingMutation } from './use-invalidating-mutation'

const listKey = (platform: SocialFollowerPlatform) =>
  `social-followers-${platform}`

export const useSocialFollowers = (
  platform: SocialFollowerPlatform,
  search: string,
) =>
  useCursorList(
    listKey(platform),
    (params) =>
      socialFollowerRepository.list({ ...params, provider: platform }),
    { search },
  )

export const useUpdateSocialAccountStatus = (
  platform: Exclude<SocialFollowerPlatform, 'telegram'>,
) =>
  useInvalidatingMutation(
    listKey(platform),
    (vars: { userId: string; status: SocialAccountStatus }) =>
      socialFollowerRepository.updateStatus({ ...vars, provider: platform }),
  )

export function useUploadFollowers(
  platform: Exclude<SocialFollowerPlatform, 'telegram'>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const file = await pickCsv()
      return file
        ? socialFollowerRepository.uploadFollowers(platform, file)
        : null
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [listKey(platform)] })
    },
  })
}
