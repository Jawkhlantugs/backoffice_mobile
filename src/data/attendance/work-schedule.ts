/** Ханын цаг, `HH:mm`. */
export type WorkHours = { start: string; end: string }

export type WorkSchedule = {
  /** `specialIds`-д байхгүй бүх хүн. */
  regular: WorkHours
  special: WorkHours
  /** Төхөөрөмж дээрх ID — нэр хадгалахгүй. */
  specialIds: readonly string[]
}

/** Тохируулаагүй үеийн утга — жинхэнэ цаг, хүмүүсийг апп дотроос сонгоно. */
export const DEFAULT_SCHEDULE: WorkSchedule = {
  regular: { start: '09:00', end: '17:00' },
  special: { start: '10:00', end: '18:00' },
  specialIds: [],
}

export function hoursOf(schedule: WorkSchedule, userId: string): WorkHours {
  return schedule.specialIds.includes(userId)
    ? schedule.special
    : schedule.regular
}

/** `9`, `930`, `9.30`, `09:30` → `09:30`. Цаг биш бол `null`. */
export function parseTime(raw: string): string | null {
  const match = /^(\d{1,2})(?:[:.,\s]?(\d{2}))?$/.exec(raw.trim())
  if (!match) return null
  const [, hours = '', minutes = '00'] = match
  if (Number(hours) > 23 || Number(minutes) > 59) return null
  return `${hours.padStart(2, '0')}:${minutes}`
}

/** Тарах нь эхлэхээс хойш байх ёстой — шөнө дамнасан ээлж дэмжихгүй. */
export function parseHours(start: string, end: string): WorkHours | null {
  const from = parseTime(start)
  const to = parseTime(end)
  return from && to && from < to ? { start: from, end: to } : null
}

function readHours(value: unknown): WorkHours | null {
  if (typeof value !== 'object' || value === null) return null
  if (!('start' in value) || !('end' in value)) return null
  return typeof value.start === 'string' && typeof value.end === 'string'
    ? parseHours(value.start, value.end)
    : null
}

/** Дискнээс уншсан JSON. Эвдэрсэн, хуучин хэлбэртэй бол `null`. */
export function parseSchedule(json: string | null): WorkSchedule | null {
  if (json === null) return null
  let value: unknown
  try {
    value = JSON.parse(json)
  } catch {
    return null
  }
  if (typeof value !== 'object' || value === null) return null
  if (!('regular' in value && 'special' in value && 'specialIds' in value))
    return null

  const regular = readHours(value.regular)
  const special = readHours(value.special)
  if (!regular || !special || !Array.isArray(value.specialIds)) return null
  return {
    regular,
    special,
    specialIds: value.specialIds.filter((id) => typeof id === 'string'),
  }
}
