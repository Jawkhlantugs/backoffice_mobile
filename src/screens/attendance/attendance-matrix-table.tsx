import { useRef, useState } from 'react'
import dayjs from 'dayjs'
import { Animated, FlatList, ScrollView, StyleSheet, View } from 'react-native'

import { AppText } from '@/components'
import type {
  AttendanceMatrix,
  AttendanceMatrixRow,
} from '@/data/attendance/attendance-matrix'
import { cn } from '@/lib/cn'
import { messages } from '@/lib/messages'

import { AttendanceMatrixCell } from './attendance-matrix-cell'

const text = messages.attendance.matrix
const NAME_WIDTH = 152
const DAY_WIDTH = 104
const TOTAL_WIDTH = 84
const TOTAL_COUNT = 3

const FORMAT = 'YYYY-MM-DD'

function isWeekend(date: string): boolean {
  const day = dayjs(date).day()
  return day === 0 || day === 6
}

/**
 * Нэр × огноо. Толгой дээшээ, нэр зүүн тийш наалдана (`DataTable`-ийн арга).
 * Мөрийн өндөр нүдний мөрийн тооноос хамаарах тул `DataTable`-д багтахгүй.
 */
export function AttendanceMatrixTable({
  matrix,
}: {
  matrix: AttendanceMatrix
}) {
  const [scrollX] = useState(() => new Animated.Value(0))
  const [offset] = useState(() =>
    scrollX.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
      extrapolateLeft: 'clamp',
    }),
  )
  const [onScroll] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
      useNativeDriver: true,
    }),
  )
  const scroller = useRef<ScrollView>(null)
  const today = dayjs().format(FORMAT)
  const width =
    NAME_WIDTH + matrix.dates.length * DAY_WIDTH + TOTAL_COUNT * TOTAL_WIDTH

  const sticky = [
    styles.sticky,
    { width: NAME_WIDTH, transform: [{ translateX: offset }] },
  ]

  const header = (
    <View className="h-9 flex-row border-b border-border bg-muted">
      <View style={{ width: NAME_WIDTH }} />
      {matrix.dates.map((date) => (
        <HeaderCell
          key={date}
          width={DAY_WIDTH}
          label={`${dayjs(date).format('MM/DD')} ${text.weekdays[dayjs(date).day()]}`}
          className={cn(
            isWeekend(date) && 'text-destructive',
            date === today && 'text-success',
          )}
        />
      ))}
      <HeaderCell width={TOTAL_WIDTH} label={text.days} />
      <HeaderCell width={TOTAL_WIDTH} label={text.totalHours} />
      <HeaderCell width={TOTAL_WIDTH} label={text.lateDays} />
      <Animated.View style={sticky}>
        <View className="flex-1 justify-center border-r border-border bg-muted px-3">
          <AppText variant="label" className="text-foreground">
            {messages.attendance.name}
          </AppText>
        </View>
      </Animated.View>
    </View>
  )

  const renderRow = ({ item }: { item: AttendanceMatrixRow }) => (
    <View className="flex-row border-b border-border bg-card">
      <View style={{ width: NAME_WIDTH }} />
      {matrix.dates.map((date) => (
        <AttendanceMatrixCell
          key={date}
          shift={item.shifts[date]}
          width={DAY_WIDTH}
        />
      ))}
      <TotalCell value={String(item.days)} />
      <TotalCell value={item.hours.toFixed(2)} />
      <TotalCell
        value={String(item.lateDays)}
        className={item.lateDays > 0 ? 'text-destructive' : undefined}
      />
      <Animated.View style={sticky}>
        <View className="flex-1 justify-center border-r border-border bg-card px-3">
          <AppText
            variant="caption"
            numberOfLines={2}
            className="font-semibold text-foreground"
          >
            {item.name}
          </AppText>
          <AppText variant="tiny" numberOfLines={1}>
            {`ID ${item.userId} · ${item.workHours.start}–${item.workHours.end}`}
          </AppText>
        </View>
      </Animated.View>
    </View>
  )

  return (
    <View className="flex-1 overflow-hidden rounded-xl border border-border bg-card">
      <Animated.ScrollView
        ref={scroller}
        horizontal
        bounces={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        // Хамгийн сүүлийн өдрүүд баруун захад — шууд тэднийг харуулна.
        onContentSizeChange={() =>
          scroller.current?.scrollToEnd({ animated: false })
        }
      >
        <FlatList
          style={{ width }}
          data={matrix.rows}
          keyExtractor={(row) => row.userId}
          renderItem={renderRow}
          ListHeaderComponent={header}
          stickyHeaderIndices={[0]}
          bounces={false}
          initialNumToRender={5}
          windowSize={5}
        />
      </Animated.ScrollView>
    </View>
  )
}

function HeaderCell({
  label,
  width,
  className,
}: {
  label: string
  width: number
  className?: string
}) {
  return (
    <View
      style={{ width }}
      className="items-center justify-center border-r border-border"
    >
      <AppText
        variant="label"
        numberOfLines={1}
        className={className || 'text-foreground'}
      >
        {label}
      </AppText>
    </View>
  )
}

function TotalCell({
  value,
  className,
}: {
  value: string
  className?: string
}) {
  return (
    <View
      style={{ width: TOTAL_WIDTH }}
      className="items-center justify-center border-r border-border"
    >
      <AppText
        variant="caption"
        numeric
        className={cn('font-semibold', className ?? 'text-foreground')}
      >
        {value}
      </AppText>
    </View>
  )
}

const styles = StyleSheet.create({
  sticky: { position: 'absolute', left: 0, top: 0, bottom: 0 },
})
