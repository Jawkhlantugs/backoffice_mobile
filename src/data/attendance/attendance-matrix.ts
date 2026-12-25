import type { Attendance } from './attendance-model'
import { hoursOf, type WorkHours, type WorkSchedule } from './work-schedule'

const SECONDS_PER_MINUTE = 60
const SECONDS_PER_HOUR = 3600

/** Нэг хүний нэг өдөр. Минутын талбар 0 бол байхгүй (`undefined`). */
export type AttendanceShift = {
  checkIn: string
  /** Ганц бүртгэлтэй бол байхгүй — явсан нь мэдэгдэхгүй. */
  checkOut?: string
  hours: number
  lateMinutes?: number
  earlyMinutes?: number
  overtimeMinutes?: number
}

export type AttendanceMatrixRow = {
  userId: string
  name: string
  workHours: WorkHours
  /** Түлхүүр нь огноо. Бүртгэлгүй өдөр байхгүй. */
  shifts: Readonly<Record<string, AttendanceShift>>
  days: number
  hours: number
  lateDays: number
}

export type AttendanceMatrix = {
  /** Дор хаяж нэг хүн бүртгүүлсэн өдрүүд, хуучнаас шинэ рүү. */
  dates: string[]
  rows: AttendanceMatrixRow[]
}

function secondsOf(time: string): number {
  const [hours = 0, minutes = 0, seconds = 0] = time.split(':').map(Number)
  return hours * SECONDS_PER_HOUR + minutes * SECONDS_PER_MINUTE + seconds
}

const roundHours = (hours: number) => Number(hours.toFixed(2))

/** Python-ий `round` шиг: яг 30 секундийг тэгш минут руу — `app.py`-тэй таарна. */
function wholeMinutes(seconds: number): number {
  const minutes = Math.round(seconds / SECONDS_PER_MINUTE)
  const isHalf = Math.abs(seconds % SECONDS_PER_MINUTE) === 30
  return isHalf && minutes % 2 !== 0 ? minutes - 1 : minutes
}

function minutesAfter(later: string, earlier: string): number | undefined {
  const minutes = wholeMinutes(secondsOf(later) - secondsOf(earlier))
  return minutes > 0 ? minutes : undefined
}

function toShift(
  times: readonly string[],
  { start, end }: WorkHours,
): AttendanceShift {
  const sorted = [...times].sort()
  const checkIn = sorted[0] ?? ''
  const checkOut = sorted.length > 1 ? sorted[sorted.length - 1] : undefined
  const lateMinutes = minutesAfter(checkIn, start)
  if (checkOut === undefined) return { checkIn, hours: 0, lateMinutes }

  return {
    checkIn,
    checkOut,
    hours: roundHours(
      (secondsOf(checkOut) - secondsOf(checkIn)) / SECONDS_PER_HOUR,
    ),
    lateMinutes,
    earlyMinutes: minutesAfter(end, checkOut),
    overtimeMinutes: minutesAfter(checkOut, end),
  }
}

/** Нэр (мөр) × огноо (багана) — `app.py`-ийн "Матриц". Хоёр захын өдөр орно. */
export function attendanceMatrix(
  { employees, punches }: Attendance,
  from: string,
  to: string,
  schedule: WorkSchedule,
): AttendanceMatrix {
  const timesByUser = new Map<string, Map<string, string[]>>()
  const dates = new Set<string>()

  for (const { userId, date, time } of punches) {
    if (date < from || date > to) continue
    dates.add(date)
    const days = timesByUser.get(userId) ?? new Map<string, string[]>()
    timesByUser.set(userId, days)
    const times = days.get(date)
    if (times) times.push(time)
    else days.set(date, [time])
  }

  const names = new Map(employees.map(({ userId, name }) => [userId, name]))
  const rows = [...timesByUser].map(([userId, days]): AttendanceMatrixRow => {
    const workHours = hoursOf(schedule, userId)
    const entries = [...days].map(
      ([date, times]) => [date, toShift(times, workHours)] as const,
    )
    const shifts = entries.map(([, shift]) => shift)
    return {
      userId,
      name: names.get(userId) ?? `ID ${userId}`,
      workHours,
      shifts: Object.fromEntries(entries),
      days: shifts.length,
      hours: roundHours(shifts.reduce((sum, shift) => sum + shift.hours, 0)),
      lateDays: shifts.filter((shift) => shift.lateMinutes).length,
    }
  })

  return {
    dates: [...dates].sort(),
    rows: rows.sort((left, right) => left.name.localeCompare(right.name)),
  }
}
