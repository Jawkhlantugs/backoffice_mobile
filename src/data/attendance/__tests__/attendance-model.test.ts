import { attendanceOn, isLanAddress } from '../attendance-model'

const employees = [
  { userId: '1', name: 'Bat' },
  { userId: '2', name: 'Anu' },
  { userId: '3', name: 'Saraa' },
  { userId: '4', name: 'Bold' },
]
const punch = (userId: string, time: string, date = '2026-12-25') => ({
  userId,
  date,
  time,
})

describe('attendanceOn', () => {
  it('эхний бүртгэл ирсэн, сүүлийнх явсан', () => {
    const [day] = attendanceOn(
      {
        employees: employees.slice(0, 1),
        punches: [
          punch('1', '18:05:00'),
          punch('1', '08:50:30'),
          punch('1', '13:00:00'),
          punch('1', '07:00:00', '2026-12-24'),
        ],
      },
      '2026-12-25',
    )

    expect(day).toMatchObject({
      checkIn: '08:50:30',
      checkOut: '18:05:00',
      workedMinutes: 9 * 60 + 15,
      times: ['08:50:30', '13:00:00', '18:05:00'],
    })
  })

  it('ганц бүртгэлтэй бол явсан цаг, нийт хугацаа байхгүй', () => {
    const [day] = attendanceOn(
      { employees, punches: [punch('1', '09:00:00')] },
      '2026-12-25',
    )

    expect(day?.checkIn).toBe('09:00:00')
    expect(day?.checkOut).toBeUndefined()
    expect(day?.workedMinutes).toBeUndefined()
  })

  it('эрт ирсэн нь эхэнд, бүртгүүлээгүй нь төгсгөлд нэрээр', () => {
    const days = attendanceOn(
      { employees, punches: [punch('1', '09:10:00'), punch('3', '08:40:00')] },
      '2026-12-25',
    )

    expect(days.map((day) => day.name)).toEqual(['Saraa', 'Bat', 'Anu', 'Bold'])
  })

  it('төхөөрөмжөөс устгагдсан ажилтны бүртгэл алга болохгүй', () => {
    const days = attendanceOn(
      { employees: [], punches: [punch('77', '09:00:00')] },
      '2026-12-25',
    )

    expect(days).toHaveLength(1)
    expect(days[0]?.name).toBe('ID 77')
  })
})

describe('isLanAddress', () => {
  it.each(['192.168.1.4', '10.0.0.8', '172.16.0.1', '172.31.255.1'])(
    'дотоод хаяг зөвшөөрнө: %s',
    (ip) => expect(isLanAddress(ip)).toBe(true),
  )

  it.each([
    '8.8.8.8',
    '172.32.0.1',
    '192.168.1.999',
    '192.168.1',
    'office',
    '',
  ])('бусдыг татгалзана: "%s"', (ip) => expect(isLanAddress(ip)).toBe(false))
})
