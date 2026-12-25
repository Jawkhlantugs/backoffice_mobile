import { View } from 'react-native'

import { AppText } from '@/components'
import type { AttendanceShift } from '@/data/attendance/attendance-matrix'
import { cn } from '@/lib/cn'
import { messages } from '@/lib/messages'

const text = messages.attendance.matrix
const MINUTES_PER_HOUR = 60

/** `app.py` шиг `Ц:ММ`. */
function hoursMinutes(minutes: number): string {
  const rest = String(minutes % MINUTES_PER_HOUR).padStart(2, '0')
  return `${Math.floor(minutes / MINUTES_PER_HOUR)}:${rest}`
}

type Line = { label: string; value: string; color?: string }

function linesOf(shift: AttendanceShift): Line[] {
  const extra = (label: string, color: string, minutes?: number): Line[] =>
    minutes ? [{ label, color, value: hoursMinutes(minutes) }] : []

  return [
    { label: text.in, value: shift.checkIn.slice(0, 5) },
    { label: text.out, value: shift.checkOut?.slice(0, 5) ?? '?' },
    { label: text.total, value: `${shift.hours}${messages.units.hours}` },
    ...extra(text.late, 'text-destructive', shift.lateMinutes),
    ...extra(text.early, 'text-warning', shift.earlyMinutes),
    ...extra(text.overtime, 'text-success', shift.overtimeMinutes),
  ]
}

/** Матрицын нэг өдөр: улаан = хоцорсон эсвэл эрт явсан, ногоон = цагтаа. */
export function AttendanceMatrixCell({
  shift,
  width,
}: {
  shift: AttendanceShift | undefined
  width: number
}) {
  if (!shift) {
    return (
      <View
        style={{ width }}
        className="items-center justify-center border-r border-border"
      >
        <AppText variant="caption">—</AppText>
      </View>
    )
  }

  const flagged = shift.lateMinutes || shift.earlyMinutes
  return (
    <View
      style={{ width }}
      className={cn(
        'border-r border-border px-2 py-1.5',
        flagged ? 'bg-destructive-subtle' : 'bg-success-subtle',
      )}
    >
      {linesOf(shift).map(({ label, value, color }) => (
        <View key={label} className="flex-row justify-between">
          <AppText variant="tiny" className={color}>
            {label}
          </AppText>
          <AppText
            variant="tiny"
            numeric
            className={cn('font-semibold', color ?? 'text-foreground')}
          >
            {value}
          </AppText>
        </View>
      ))}
    </View>
  )
}
