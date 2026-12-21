import type { QueryClient } from '@tanstack/react-query'

import type { ExchangeUser } from '@/data/exchange-user/exchange-user-model'
import { exchangeUserRepository } from '@/data/exchange-user/exchange-user-repository'
import {
  sameBanState,
  withSecurityBan,
  withUserBan,
  type BanKind,
} from '@/data/exchange-user/user-ban'
import type { UserSecurity } from '@/data/exchange-user/user-security-model'
import { userSecurityRepository } from '@/data/exchange-user/user-security-repository'
import { logger } from '@/lib/logger'

export const securityKey = (uid: string) => ['user-security', uid] as const
export const userDetailKey = (uid: string) =>
  ['exchange-users', 'detail', uid] as const

/** Нийт ~40 секунд — үүнээс удвал серверийн утгыг байгаагаар нь харуулна. */
const POLL_DELAYS_MS = [1_500, 3_000, 6_000, 12_000, 18_000]

/** Дараагийн өөрчлөлт өмнөх хүлээлтийг хүчингүй болгоно. */
const latestRun = new Map<string, symbol>()

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Серверийн баталсан төлөвийг дэлгэцэнд шууд тусгана. */
export async function applyBan(
  client: QueryClient,
  uid: string,
  kind: BanKind,
  isBan: boolean,
): Promise<void> {
  // Замдаа яваа хуучин хариу шинэ төлөвийг дарж бичихээс сэргийлнэ.
  await Promise.all([
    client.cancelQueries({ queryKey: userDetailKey(uid) }),
    client.cancelQueries({ queryKey: securityKey(uid) }),
  ])
  client.setQueryData<ExchangeUser>(
    userDetailKey(uid),
    (user) => user && withUserBan(user, kind, isBan),
  )
  client.setQueryData<UserSecurity>(
    securityKey(uid),
    (security) => security && withSecurityBan(security, kind, isBan),
  )
}

/**
 * Хоригийг compliance бичдэг ч `/users/detail` өөр системээс уншдаг тул хэсэг
 * хугацаанд хуучин утга буцаана. Таарах хүртэл дахин уншина; хуучин хариуг
 * дэлгэцэнд гаргахгүй.
 */
export async function syncBanState(
  client: QueryClient,
  uid: string,
): Promise<void> {
  const run = Symbol(uid)
  latestRun.set(uid, run)

  for (const delay of POLL_DELAYS_MS) {
    await wait(delay)
    if (latestRun.get(uid) !== run) return

    const shownUser = client.getQueryData<ExchangeUser>(userDetailKey(uid))
    // Гарсан (cache цэвэрлэгдсэн) бол хэрэглэгчийн мэдээллийг буцааж бичихгүй.
    if (!shownUser) return
    const shownSecurity = client.getQueryData<UserSecurity>(securityKey(uid))

    try {
      const [user, security] = await Promise.all([
        exchangeUserRepository.byId(uid),
        userSecurityRepository.get(uid),
      ])
      if (latestRun.get(uid) !== run) return
      if (!client.getQueryData(userDetailKey(uid))) return
      if (sameBanState([user, security], [shownUser, shownSecurity])) {
        client.setQueryData(userDetailKey(uid), user)
        client.setQueryData(securityKey(uid), security)
        latestRun.delete(uid)
        return
      }
    } catch (error) {
      // Хориг өөрөө амжилттай — уншилт унавал дараагийн удаад дахин оролдоно.
      logger.warn('Хоригийн төлөв уншиж чадсангүй', error)
    }
  }

  latestRun.delete(uid)
  await Promise.all([
    client.invalidateQueries({ queryKey: userDetailKey(uid) }),
    client.invalidateQueries({ queryKey: securityKey(uid) }),
  ])
}
