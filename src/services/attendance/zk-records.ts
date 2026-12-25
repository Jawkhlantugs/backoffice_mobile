import { viewOf } from './zk-packet'

export type ZkUser = { userId: string; name: string }

/** Төхөөрөмжийн ханын цаг — цагийн бүсгүй тул `Date` болгохгүй. */
export type ZkPunch = { userId: string; date: string; time: string }

type UserRecord = ZkUser & { uid: number }

/** Хүснэгтийн эхний 4 байт нь нийт хэмжээ. */
const SIZE_PREFIX = 4
const USER_SIZES = [28, 72] as const
const PUNCH_SIZES = [8, 16, 40] as const

const pad = (value: number) => String(value).padStart(2, '0')

/** NUL хүртэлх текст. 24 байтад таслагдсан кирилл үсгийн үлдэгдлийг хаяна. */
function text(record: Uint8Array, start: number, length: number): string {
  const field = record.subarray(start, start + length)
  const end = field.indexOf(0)
  return new TextDecoder()
    .decode(end === -1 ? field : field.subarray(0, end))
    .replace(/\uFFFD/g, '')
    .trim()
}

/**
 * Бичлэгийн хэмжээ firmware-ээс хамаарна. Яг хуваагдахгүй байж болно: тоог
 * асуусны дараа хүн бүртгүүлбэл хүснэгт нэг мөрөөр урт ирнэ.
 */
function recordSize<T extends number>(
  sizes: readonly [T, ...T[]],
  table: Uint8Array,
  count: number,
): T {
  const actual = viewOf(table).getUint32(0, true) / count
  return sizes.reduce((best, size) =>
    Math.abs(size - actual) < Math.abs(best - actual) ? size : best,
  )
}

function splitRecords(table: Uint8Array, size: number): Uint8Array[] {
  const records: Uint8Array[] = []
  for (let at = SIZE_PREFIX; at + size <= table.length; at += size) {
    records.push(table.subarray(at, at + size))
  }
  return records
}

/** Нууц үг, картын дугаар мөн энэ бичлэгт байдаг — зориуд уншихгүй. */
export function parseUsers(table: Uint8Array, count: number): UserRecord[] {
  if (count === 0 || table.length <= SIZE_PREFIX) return []
  const size = recordSize(USER_SIZES, table, count)

  return splitRecords(table, size).map((record) => {
    const view = viewOf(record)
    const userId =
      size === 28 ? String(view.getUint32(24, true)) : text(record, 48, 24)
    const name = size === 28 ? text(record, 8, 8) : text(record, 11, 24)
    return {
      uid: view.getUint16(0, true),
      userId,
      name: name || `ID ${userId}`,
    }
  })
}

/** Сар бүрийг 31 хоногоор тооцсон секунд, 2000 оноос. */
function decodeTime(raw: number): { date: string; time: string } {
  const days = Math.floor(raw / 86_400)
  const months = Math.floor(days / 31)
  const year = 2000 + Math.floor(months / 12)
  return {
    date: `${year}-${pad((months % 12) + 1)}-${pad((days % 31) + 1)}`,
    time: [Math.floor(raw / 3600) % 24, Math.floor(raw / 60) % 60, raw % 60]
      .map(pad)
      .join(':'),
  }
}

export function parsePunches(
  table: Uint8Array,
  count: number,
  users: readonly UserRecord[],
): ZkPunch[] {
  if (count === 0 || table.length <= SIZE_PREFIX) return []
  const size = recordSize(PUNCH_SIZES, table, count)
  const userIdByUid = new Map(users.map((user) => [user.uid, user.userId]))

  return splitRecords(table, size).map((record) => {
    const view = viewOf(record)
    switch (size) {
      case 8: {
        const uid = view.getUint16(0, true)
        return {
          userId: userIdByUid.get(uid) ?? String(uid),
          ...decodeTime(view.getUint32(3, true)),
        }
      }
      case 16:
        return {
          userId: String(view.getUint32(0, true)),
          ...decodeTime(view.getUint32(4, true)),
        }
      case 40:
        return {
          userId: text(record, 2, 24),
          ...decodeTime(view.getUint32(27, true)),
        }
    }
  })
}

const MAX_IMPLAUSIBLE_RATIO = 0.1

function isPlausible({ userId, date }: ZkPunch): boolean {
  const [year = 0, month = 0, day = 0] = date.split('-').map(Number)
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return /^[\x21-\x7e]+$/.test(userId) && year > 2000 && day <= daysInMonth
}

/**
 * Буруу цаг харуулснаас алдаа өгсөн нь дээр. Цөөн хэдэн мөр зөвшөөрнө:
 * тог тасарсны дараа төхөөрөмжийн цаг 2000 он болж бүртгэсэн байж болно.
 */
export function looksCorrupted(punches: readonly ZkPunch[]): boolean {
  const bad = punches.filter((punch) => !isPlausible(punch)).length
  return bad > punches.length * MAX_IMPLAUSIBLE_RATIO
}
