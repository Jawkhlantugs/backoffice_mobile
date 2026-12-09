/**
 * Backend (`admin-service/src/const/admin-alert.ts`) push-д `{ event, refId }`
 * л явуулдаг — зам явуулдаггүй. Жагсаалт `?refId=`-ээр бичлэгээ нээнэ.
 */
const RECORD_LIST_BY_EVENT = new Map<string, string>([
  ['BANK_WITHDRAWAL_PROCESSING', '/finance/bank-withdrawals'],
  ['EXCHANGE_TXN_MANUAL_REFUND', '/finance/bank-exchange-bank-txn'],
  ['BUYNOW_ORDER_ERROR', '/finance/buynow-orders'],
  ['CONVERT_PARTIALLY_COMPLETED', '/finance/convert'],
  ['CRYPTO_WITHDRAW_FAILED', '/finance/crypto-withdrawal'],
  ['CRYPTO_WITHDRAW_SUSPENDED', '/finance/crypto-withdrawal'],
])

const SUPPORT_TICKET_NEW = 'SUPPORT_TICKET_NEW'
// refId = `ticketId:messageId` — backend мессеж бүрийг тусад нь dedupe хийдэг тул.
const SUPPORT_TICKET_MESSAGE = 'SUPPORT_TICKET_MESSAGE'
const TAKE_ACTION_SUBMITTED = 'TAKE_ACTION_SUBMITTED'

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

/** Зөвхөн апп доторх зам (`/support/1`) — гадаад URL, `//host`-ийг нээхгүй. */
function internalUrl(value: unknown): string | null {
  return typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//')
    ? value
    : null
}

function withSegment(base: string, refId: string | undefined): string {
  return refId ? `${base}/${encodeURIComponent(refId)}` : base
}

/** Мэдэгдлийн `data` → апп доторх зам. Танихгүй event бол `null` — нээхгүй. */
export function pushRouteOf(data: Record<string, unknown>): string | null {
  const event = textOf(data.event)
  const refId = textOf(data.refId)

  const list = event ? RECORD_LIST_BY_EVENT.get(event) : undefined
  if (list) return refId ? `${list}?refId=${encodeURIComponent(refId)}` : list

  if (event === SUPPORT_TICKET_NEW) return withSegment('/support', refId)
  if (event === SUPPORT_TICKET_MESSAGE) {
    return withSegment('/support', textOf(refId?.split(':')[0]))
  }
  // refId нь `uTakeId`; байхгүй үед backend `uid` тавьдаг — дэлгэрэнгүй "олдсонгүй" гэнэ.
  if (event === TAKE_ACTION_SUBMITTED) {
    return refId ? withSegment('/take-action/user', refId) : '/take-action'
  }

  return internalUrl(data.url)
}
