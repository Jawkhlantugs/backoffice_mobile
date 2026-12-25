import dayjs from 'dayjs'

import type { Attendance } from '@/data/attendance/attendance-model'

/** Зохиомол ажилтнууд — демо горим локал сүлжээ рүү хандахгүй. */
const STAFF: readonly { name: string; times: readonly string[] }[] = [
  { name: 'Enkh B.', times: ['08:52:10', '13:04:31', '18:06:45'] },
  { name: 'Saraa T.', times: ['08:58:02', '18:01:19'] },
  { name: 'Bat D.', times: ['09:07:44'] },
  { name: 'Nomin G.', times: [] },
]

export function demoAttendance(): Attendance {
  const dates = [0, 1, 2].map((offset) =>
    dayjs().subtract(offset, 'day').format('YYYY-MM-DD'),
  )
  const employees = STAFF.map(({ name }, index) => ({
    userId: String(index + 1),
    name,
  }))

  return {
    employees,
    punches: dates.flatMap((date) =>
      STAFF.flatMap(({ times }, index) =>
        times.map((time) => ({ userId: String(index + 1), date, time })),
      ),
    ),
  }
}
