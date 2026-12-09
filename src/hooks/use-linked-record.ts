import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'

export type LinkedRecord<T> = {
  refId: string | undefined
  query: UseQueryResult<T>
}

/**
 * Жагсаалтын `?refId=` (push-аас ирсэн) бичлэгийг id-аар татна. Key нь
 * жагсаалтынхтай ижил эхлэлтэй — mutation-ы invalidate үүнийг ч шинэчилнэ.
 */
export function useLinkedRecord<T>(
  key: string,
  fetch: (refId: string) => Promise<T>,
): LinkedRecord<T> {
  const { refId } = useLocalSearchParams<{ refId?: string }>()

  const query = useQuery({
    queryKey: [key, 'linked', refId],
    queryFn: () => fetch(refId ?? ''),
    enabled: Boolean(refId),
  })

  return { refId, query }
}
