import { useState } from 'react'
import dayjs from 'dayjs'
import { StatusBar } from 'expo-status-bar'
import { Modal, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import {
  AppText,
  EmptyState,
  FilterChips,
  IconButton,
  type FilterChip,
} from '@/components'
import { attendanceMatrix } from '@/data/attendance/attendance-matrix'
import type { Attendance } from '@/data/attendance/attendance-model'
import { useWorkSchedule } from '@/hooks/use-attendance'
import { messages } from '@/lib/messages'
import { spacing } from '@/theme/tokens'

import { AttendanceMatrixTable } from './attendance-matrix-table'

const text = messages.attendance.matrix
const FORMAT = 'YYYY-MM-DD'

type Range = 'week' | 'month' | 'previousMonth'

const rangeChips = (): FilterChip<Range>[] => [
  { value: 'week', label: text.ranges.week },
  { value: 'month', label: text.ranges.month },
  { value: 'previousMonth', label: text.ranges.previousMonth },
]

function boundsOf(range: Range): { from: string; to: string } {
  const now = dayjs()
  if (range === 'week') {
    // Даваагаас — dayjs-ийн долоо хоног Нямаас эхэлдэг.
    const monday = now.subtract((now.day() + 6) % 7, 'day')
    return { from: monday.format(FORMAT), to: now.format(FORMAT) }
  }
  const month = range === 'month' ? now : now.subtract(1, 'month')
  return {
    from: month.startOf('month').format(FORMAT),
    to: month.endOf('month').format(FORMAT),
  }
}

/**
 * Хэвтээ бүтэн дэлгэцийн матриц. Апп зөвхөн босоо (`app.json`) тул
 * төхөөрөмжийг биш, агуулгыг 90° эргүүлнэ: native сан, шинэ build хэрэггүй,
 * утасны эргэлтийн түгжээ асаалттай ч ажиллана.
 */
export function AttendanceLandscape({
  visible,
  attendance,
  onClose,
}: {
  visible: boolean
  attendance: Attendance
  onClose: () => void
}) {
  return (
    <Modal
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <StatusBar hidden />
      <LandscapeContent attendance={attendance} onClose={onClose} />
    </Modal>
  )
}

function LandscapeContent({
  attendance,
  onClose,
}: {
  attendance: Attendance
  onClose: () => void
}) {
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const [range, setRange] = useState<Range>('month')
  const { schedule } = useWorkSchedule()
  const { from, to } = boundsOf(range)
  const matrix = attendanceMatrix(attendance, from, to, schedule)

  return (
    <View className="flex-1 bg-background">
      <View
        className="absolute gap-2 bg-background"
        style={{
          width: height,
          height: width,
          left: (width - height) / 2,
          top: (height - width) / 2,
          transform: [{ rotate: '90deg' }],
          // Эргэсний дараа утасны дээд зах (камер) зүүн талд ирнэ.
          paddingLeft: Math.max(insets.top, spacing.md),
          paddingRight: Math.max(insets.bottom, spacing.md),
          paddingVertical: spacing.md,
        }}
      >
        <View className="flex-row items-center gap-4">
          <AppText variant="title">{text.title}</AppText>
          <View className="flex-1">
            <FilterChips
              chips={rangeChips()}
              value={range}
              onChange={setRange}
            />
          </View>
          <IconButton
            icon="close"
            label={messages.common.close}
            size="sm"
            onPress={onClose}
          />
        </View>

        {matrix.rows.length === 0 ? (
          <View className="flex-1 justify-center">
            <EmptyState icon="clock" title={text.empty} />
          </View>
        ) : (
          <AttendanceMatrixTable key={range} matrix={matrix} />
        )}
      </View>
    </View>
  )
}
