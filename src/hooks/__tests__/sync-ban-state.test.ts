import { QueryClient } from '@tanstack/react-query'

import type { ExchangeUser } from '@/data/exchange-user/exchange-user-model'
import { exchangeUserRepository } from '@/data/exchange-user/exchange-user-repository'
import type { UserSecurity } from '@/data/exchange-user/user-security-model'
import { userSecurityRepository } from '@/data/exchange-user/user-security-repository'

import {
  applyBan,
  securityKey,
  syncBanState,
  userDetailKey,
} from '../sync-ban-state'

jest.mock('@/data/exchange-user/exchange-user-repository', () => ({
  exchangeUserRepository: { byId: jest.fn() },
}))
jest.mock('@/data/exchange-user/user-security-repository', () => ({
  userSecurityRepository: { get: jest.fn() },
}))
jest.mock('@/lib/logger', () => ({ logger: { warn: jest.fn() } }))

const byId = jest.mocked(exchangeUserRepository.byId)
const getSecurity = jest.mocked(userSecurityRepository.get)

const frozen: ExchangeUser = {
  id: 'u-1',
  email: 'bat@xmeta.mn',
  canTrade: true,
  canWithdraw: false,
}
const opened: ExchangeUser = { ...frozen, canWithdraw: true }
const security: UserSecurity = {
  uid: 'u-1',
  softwareTokenEnabled: true,
  antiPhishingEnabled: false,
  whiteListEnabled: false,
  smsEnabled: false,
}

let client: QueryClient
const shown = () => client.getQueryData<ExchangeUser>(userDetailKey('u-1'))

beforeEach(async () => {
  jest.useFakeTimers()
  jest.resetAllMocks()
  getSecurity.mockResolvedValue(security)
  client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  })
  client.setQueryData(userDetailKey('u-1'), frozen)
  client.setQueryData(securityKey('u-1'), security)
  await applyBan(client, 'u-1', 'withdraw', false)
})

afterEach(() => {
  client.clear()
  jest.useRealTimers()
})

describe('хориг гаргасны дараах төлөв', () => {
  it('серверийг хүлээлгүй шууд идэвхтэй болно', () => {
    expect(shown()?.canWithdraw).toBe(true)
  })

  it('хуучин хариу төлөвийг буцаахгүй, таарах хүртэл дахин уншина', async () => {
    byId.mockResolvedValueOnce(frozen).mockResolvedValue(opened)
    const sync = syncBanState(client, 'u-1')

    await jest.advanceTimersByTimeAsync(1_500)
    expect(byId).toHaveBeenCalledTimes(1)
    expect(shown()?.canWithdraw).toBe(true)

    await jest.advanceTimersByTimeAsync(3_000)
    await sync
    expect(byId).toHaveBeenCalledTimes(2)
    expect(shown()).toEqual(opened)
  })

  it('уншилт нэг удаа унавал үргэлжлүүлнэ', async () => {
    byId.mockRejectedValueOnce(new Error('offline')).mockResolvedValue(opened)
    const sync = syncBanState(client, 'u-1')

    await jest.advanceTimersByTimeAsync(4_500)
    await sync
    expect(byId).toHaveBeenCalledTimes(2)
  })

  it('сервер огт өөрчлөгдөөгүй бол эцэст нь дахин уншуулахаар тэмдэглэнэ', async () => {
    byId.mockResolvedValue(frozen)
    const sync = syncBanState(client, 'u-1')

    await jest.advanceTimersByTimeAsync(60_000)
    await sync
    expect(client.getQueryState(userDetailKey('u-1'))?.isInvalidated).toBe(true)
  })

  it('cache цэвэрлэгдсэн бол (logout) хэрэглэгчийг буцааж бичихгүй', async () => {
    byId.mockResolvedValue(opened)
    const sync = syncBanState(client, 'u-1')
    client.clear()

    await jest.advanceTimersByTimeAsync(60_000)
    await sync
    expect(byId).not.toHaveBeenCalled()
    expect(shown()).toBeUndefined()
  })
})
