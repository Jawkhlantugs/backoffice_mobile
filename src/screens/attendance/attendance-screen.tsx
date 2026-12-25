import { useState } from 'react'
import dayjs from 'dayjs'
import { View } from 'react-native'

import {
  AppButton,
  AppHeader,
  AppText,
  DateField,
  EmptyState,
  ProgressBar,
  QueryListScreen,
  Screen,
  type FilterChip,
  type RecordView,
} from '@/components'
import { useScreenLeading } from '@/core/navigation/use-screen-leading'
import {
  attendanceOn,
  type AttendanceDay,
} from '@/data/attendance/attendance-model'
import {
  useAttendance,
  useAttendanceDevice,
  useCanViewAttendance,
  useWorkSchedule,
} from '@/hooks/use-attendance'
import { formatDuration } from '@/lib/date'
import { messages } from '@/lib/messages'

import { AttendanceDeviceSheet } from './attendance-device-sheet'
import { AttendanceLandscape } from './attendance-landscape'
import { WorkScheduleSheet } from './work-schedule-sheet'

const text = messages.attendance
const MS_PER_MINUTE = 60_000

type StatusFilter = 'all' | 'present' | 'absent'

const statusChips = (): FilterChip<StatusFilter>[] => [
  { value: 'all', label: messages.common.all },
  { value: 'present', label: text.statuses.present },
  { value: 'absent', label: text.statuses.absent },
]

const today = () => dayjs().format('YYYY-MM-DD')

function toRecord(day: AttendanceDay): RecordView {
  const present = day.checkIn !== undefined
  return {
    title: day.name,
    status: present
      ? { label: text.statuses.present, tone: 'success' }
      : { label: text.statuses.absent, tone: 'neutral' },
    fields: [
      { label: text.checkIn, value: day.checkIn },
      { label: text.checkOut, value: day.checkOut },
      {
        label: text.worked,
        value:
          day.workedMinutes === undefined
            ? undefined
            : formatDuration(day.workedMinutes * MS_PER_MINUTE),
      },
    ],
    details: [
      { label: text.punches, value: day.times.join(', ') },
      { label: text.userId, value: day.userId },
    ],
  }
}

/** Оффисын төхөөрөмжөөс ажилтнуудын ирсэн, явсан цагийг өдрөөр харуулна. */
export function AttendanceScreen() {
  const leading = useScreenLeading()
  const allowed = useCanViewAttendance()
  const { ip, setIp } = useAttendanceDevice()
  const { query, progress } = useAttendance(ip)
  const [date, setDate] = useState(today)
  const [status, setStatus] = useState<StatusFilter>('all')
  const [editing, setEditing] = useState(false)
  const [sheetKey, setSheetKey] = useState(0)
  const [landscape, setLandscape] = useState(false)
  const { schedule, setSchedule } = useWorkSchedule()
  const [scheduling, setScheduling] = useState(false)

  const days = query.data
    ? attendanceOn(query.data, date).filter(
        (day) =>
          status === 'all' || (status === 'present') === Boolean(day.checkIn),
      )
    : undefined

  function openDeviceSheet() {
    // Шинэ key — өмнө нь бичээд хадгалаагүй утга үлдэхгүй.
    setSheetKey((current) => current + 1)
    setEditing(true)
  }

  function openScheduleSheet() {
    setSheetKey((current) => current + 1)
    setScheduling(true)
  }

  if (!allowed || ip === null) {
    return (
      <Screen>
        <AppHeader title={text.title} leading={leading} />
        <View className="flex-1 justify-center">
          {allowed ? (
            <EmptyState
              icon="clock"
              title={text.device.setupTitle}
              description={text.device.hint}
              action={{
                label: text.device.setup,
                onPress: openDeviceSheet,
              }}
            />
          ) : (
            <EmptyState
              icon="lock"
              title={messages.nav.noAccess}
              description={messages.nav.routeNoAccessHint}
            />
          )}
        </View>
        {deviceSheet()}
      </Screen>
    )
  }

  function deviceSheet() {
    return (
      <AttendanceDeviceSheet
        key={sheetKey}
        visible={editing}
        ip={ip}
        onClose={() => setEditing(false)}
        onSave={(next) => {
          setEditing(false)
          if (next === ip) void query.refetch()
          else setIp(next)
        }}
      />
    )
  }

  return (
    <>
      <QueryListScreen
        title={text.title}
        subtitle={ip}
        query={{
          data: days,
          // Алдааны дараах "Дахин оролдох" үед ч ачаалж байгаа нь харагдана.
          isPending: query.isPending || (query.isError && query.isFetching),
          error: query.error,
          refetch: query.refetch,
        }}
        keyExtractor={(day) => day.userId}
        record={toRecord}
        searchText={(day) => `${day.name} ${day.userId}`}
        searchPlaceholder={text.searchPlaceholder}
        tableLabels={{ title: text.name }}
        emptyIcon="clock"
        emptyLabel={text.empty}
        statusChips={{
          chips: statusChips(),
          value: status,
          onChange: setStatus,
        }}
        headerActions={[
          {
            icon: 'settings',
            label: text.device.title,
            onPress: openDeviceSheet,
          },
        ]}
        filters={
          <>
            <DateField
              label={text.date}
              value={date}
              onChange={(next) => setDate(next ?? today())}
              clearable={false}
              quickPicks={['today', 'yesterday']}
            />
            {query.data ? (
              <View className="flex-row gap-2">
                <AppButton
                  label={text.matrix.open}
                  icon="table"
                  variant="secondary"
                  size="md"
                  className="flex-1"
                  onPress={() => setLandscape(true)}
                />
                <AppButton
                  label={text.schedule.title}
                  icon="clock"
                  variant="secondary"
                  size="md"
                  className="flex-1"
                  onPress={openScheduleSheet}
                />
              </View>
            ) : null}
            {progress === null ? null : (
              <View className="gap-1.5">
                <AppText variant="caption">
                  {`${text.reading} ${Math.round(progress * 100)}%`}
                </AppText>
                <ProgressBar percent={progress * 100} />
              </View>
            )}
          </>
        }
      />
      {query.data ? (
        <>
          <AttendanceLandscape
            visible={landscape}
            attendance={query.data}
            onClose={() => setLandscape(false)}
          />
          <WorkScheduleSheet
            key={`schedule-${sheetKey}`}
            visible={scheduling}
            schedule={schedule}
            employees={query.data.employees}
            onClose={() => setScheduling(false)}
            onSave={(next) => {
              setSchedule(next)
              setScheduling(false)
            }}
          />
        </>
      ) : null}
      {deviceSheet()}
    </>
  )
}
