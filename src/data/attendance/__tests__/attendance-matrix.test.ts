import { attendanceMatrix } from '../attendance-matrix'
import { DEFAULT_SCHEDULE } from '../work-schedule'

const employees = [
  { userId: '1', name: 'Saraa' },
  { userId: '2', name: 'Bat' },
  { userId: '3', name: 'Anu' },
]
const day = (userId: string, date: string, ...times: string[]) =>
  times.map((time) => ({ userId, date, time }))

const build = (punches: ReturnType<typeof day>) =>
  attendanceMatrix({ employees, punches }, '2026-12-01', '2026-12-31', {
    ...DEFAULT_SCHEDULE,
    specialIds: ['2'],
  })

const shiftOf = (...times: string[]) =>
  build(day('1', '2026-12-02', ...times)).rows[0]?.shifts['2026-12-02']

describe('attendanceMatrix', () => {
  it('хугацаанд багтсан өдрүүд дарааллаараа, зөвхөн бүртгэлтэй хүмүүс нэрээр', () => {
    const { dates, rows } = build([
      ...day('1', '2026-12-31', '09:00:00'),
      ...day('2', '2026-12-01', '09:00:00'),
      ...day('2', '2026-11-30', '09:00:00'),
      ...day('3', '2027-01-01', '09:00:00'),
    ])

    expect(dates).toEqual(['2026-12-01', '2026-12-31'])
    expect(rows.map((row) => row.name)).toEqual(['Bat', 'Saraa'])
    expect(rows[0]?.shifts['2026-12-31']).toBeUndefined()
  })

  it('хоцролт, илүү цаг — app.py-тэй ижил 09:00–17:00', () => {
    expect(shiftOf('18:30:00', '09:20:00', '13:00:00')).toEqual({
      checkIn: '09:20:00',
      checkOut: '18:30:00',
      hours: 9.17,
      lateMinutes: 20,
      earlyMinutes: undefined,
      overtimeMinutes: 90,
    })
  })

  it('хүн бүрийг өөрийнх нь ажлын цагаар бодно', () => {
    const { rows } = build([
      ...day('1', '2026-12-02', '09:30:00', '17:30:00'),
      ...day('2', '2026-12-02', '09:30:00', '17:30:00'),
    ])
    const [bat, saraa] = rows

    expect(bat).toMatchObject({
      lateDays: 0,
      workHours: { start: '10:00', end: '18:00' },
    })
    expect(bat?.shifts['2026-12-02']).toMatchObject({
      lateMinutes: undefined,
      earlyMinutes: 30,
      overtimeMinutes: undefined,
    })
    expect(saraa?.shifts['2026-12-02']).toMatchObject({
      lateMinutes: 30,
      earlyMinutes: undefined,
      overtimeMinutes: 30,
    })
  })

  it('30 секундийг app.py шиг тэгш минут руу бүхэлчилнэ', () => {
    expect(shiftOf('09:00:30')?.lateMinutes).toBeUndefined()
    expect(shiftOf('09:01:30')?.lateMinutes).toBe(2)
    expect(shiftOf('09:06:30')?.lateMinutes).toBe(6)
  })

  it('цагтаа ирээд эрт явсан', () => {
    expect(shiftOf('08:55:00', '16:15:00')).toMatchObject({
      lateMinutes: undefined,
      earlyMinutes: 45,
      overtimeMinutes: undefined,
    })
  })

  it('ганц бүртгэлтэй бол эрт явсан гэж тооцохгүй', () => {
    expect(shiftOf('08:55:00')).toEqual({
      checkIn: '08:55:00',
      hours: 0,
      lateMinutes: undefined,
    })
  })

  it('мөрийн нийлбэр', () => {
    const { rows } = build([
      ...day('1', '2026-12-01', '09:00:00', '17:00:00'),
      ...day('1', '2026-12-02', '10:00:00', '17:30:00'),
      ...day('1', '2026-12-03', '09:30:00'),
    ])

    expect(rows[0]).toMatchObject({ days: 3, hours: 15.5, lateDays: 2 })
  })
})
