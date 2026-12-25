import {
  DEFAULT_SCHEDULE,
  hoursOf,
  parseHours,
  parseSchedule,
  parseTime,
} from '../work-schedule'

describe('parseTime', () => {
  it.each([
    ['9', '09:00'],
    ['10', '10:00'],
    ['930', '09:30'],
    ['1000', '10:00'],
    ['9.30', '09:30'],
    [' 18:00 ', '18:00'],
  ])('%s → %s', (raw, expected) => expect(parseTime(raw)).toBe(expected))

  it.each(['', '24:00', '10:60', '10:0', 'abc', '10:00:00'])(
    '%s бол цаг биш',
    (raw) => expect(parseTime(raw)).toBeNull(),
  )
})

it('тарах нь эхлэхээс хойш', () => {
  expect(parseHours('10', '18')).toEqual({ start: '10:00', end: '18:00' })
  expect(parseHours('18:00', '10:00')).toBeNull()
  expect(parseHours('10:00', '10:00')).toBeNull()
})

it('сонгосон хүмүүс өөр цагаар, бусад нь үндсэн цагаар', () => {
  const schedule = { ...DEFAULT_SCHEDULE, specialIds: ['7'] }
  expect(hoursOf(schedule, '7')).toBe(schedule.special)
  expect(hoursOf(schedule, '8')).toBe(schedule.regular)
})

describe('parseSchedule', () => {
  it('хадгалснаа буцааж уншина', () => {
    const schedule = { ...DEFAULT_SCHEDULE, specialIds: ['7', '12'] }
    expect(parseSchedule(JSON.stringify(schedule))).toEqual(schedule)
  })

  it.each([
    null,
    '',
    '{',
    'null',
    '[]',
    '{"regular":{},"special":{},"specialIds":[]}',
    JSON.stringify({ ...DEFAULT_SCHEDULE, specialIds: 'x' }),
  ])('эвдэрсэн утга: %s', (json) => expect(parseSchedule(json)).toBeNull())
})
