export type AttendanceEmployee = { userId: string; name: string }

/** Төхөөрөмжийн ханын цаг: `YYYY-MM-DD`, `HH:mm:ss`. */
export type AttendancePunch = { userId: string; date: string; time: string }

export type Attendance = {
  employees: AttendanceEmployee[]
  punches: AttendancePunch[]
}

export type AttendanceDay = AttendanceEmployee & {
  /** Тухайн өдрийн бүх бүртгэл, эрт нь эхэнд. Хоосон бол бүртгүүлээгүй. */
  times: string[]
  checkIn?: string
  /** Ганц бүртгэлтэй бол байхгүй — хараахан яваагүй. */
  checkOut?: string
  workedMinutes?: number
}

const PRIVATE_IPV4 = [
  /^10\.\d+\.\d+\.\d+$/,
  /^192\.168\.\d+\.\d+$/,
  /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/,
]

/** Зөвхөн дотоод сүлжээний IPv4 — апп интернэт рүү UDP илгээхгүй. */
export function isLanAddress(value: string): boolean {
  return (
    PRIVATE_IPV4.some((pattern) => pattern.test(value)) &&
    value.split('.').every((part) => Number(part) <= 255)
  )
}

function minutesOf(time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function toDay(employee: AttendanceEmployee, punches: string[]): AttendanceDay {
  const times = [...punches].sort()
  const checkIn = times[0]
  const checkOut = times.length > 1 ? times[times.length - 1] : undefined
  return {
    ...employee,
    times,
    checkIn,
    checkOut,
    workedMinutes:
      checkIn && checkOut
        ? minutesOf(checkOut) - minutesOf(checkIn)
        : undefined,
  }
}

/**
 * Нэг өдрийн жагсаалт: эхний бүртгэл = ирсэн, сүүлийнх = явсан. Ирсэн нь
 * дээрээ (эрт ирсэн нь эхэнд), бүртгүүлээгүй нь доороо нэрээр.
 */
export function attendanceOn(
  { employees, punches }: Attendance,
  date: string,
): AttendanceDay[] {
  const timesById = new Map<string, string[]>()
  for (const punch of punches) {
    if (punch.date !== date) continue
    timesById.set(punch.userId, [
      ...(timesById.get(punch.userId) ?? []),
      punch.time,
    ])
  }

  // Төхөөрөмжөөс устгагдсан ажилтны хуучин бүртгэл нэргүй үлддэг.
  const known = new Set(employees.map((employee) => employee.userId))
  const removed = [...timesById.keys()]
    .filter((userId) => !known.has(userId))
    .map((userId) => ({ userId, name: `ID ${userId}` }))

  return [...employees, ...removed]
    .map((employee) => toDay(employee, timesById.get(employee.userId) ?? []))
    .sort((left, right) => {
      if (left.checkIn && right.checkIn)
        return left.checkIn.localeCompare(right.checkIn)
      if (left.checkIn) return -1
      if (right.checkIn) return 1
      return left.name.localeCompare(right.name)
    })
}
