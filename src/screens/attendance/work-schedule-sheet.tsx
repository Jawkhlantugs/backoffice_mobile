import { useState } from 'react'
import { FlatList, Pressable, View } from 'react-native'

import {
  AppButton,
  AppIcon,
  AppInput,
  AppText,
  BackofficeBottomSheet,
} from '@/components'
import type { AttendanceEmployee } from '@/data/attendance/attendance-model'
import {
  parseHours,
  type WorkHours,
  type WorkSchedule,
} from '@/data/attendance/work-schedule'
import { cn } from '@/lib/cn'
import { messages } from '@/lib/messages'
import { iconSize } from '@/theme/tokens'

const text = messages.attendance.schedule

/**
 * Үндсэн цаг, өөр цаг, түүгээр ажилладаг хүмүүс. Нээгдэх бүрд `key`-ээр
 * шинээр эхэлнэ. Хүмүүсийг дотор нь жагсаана — давхар Modal нээхгүй.
 */
export function WorkScheduleSheet({
  visible,
  schedule,
  employees,
  onClose,
  onSave,
}: {
  visible: boolean
  schedule: WorkSchedule
  employees: readonly AttendanceEmployee[]
  onClose: () => void
  onSave: (schedule: WorkSchedule) => void
}) {
  const [regular, setRegular] = useState(schedule.regular)
  const [special, setSpecial] = useState(schedule.special)
  const [ids, setIds] = useState(schedule.specialIds)

  const regularHours = parseHours(regular.start, regular.end)
  const specialHours = parseHours(special.start, special.end)
  const sorted = [...employees].sort((left, right) =>
    left.name.localeCompare(right.name),
  )

  const toggle = (userId: string) =>
    setIds((current) =>
      current.includes(userId)
        ? current.filter((id) => id !== userId)
        : [...current, userId],
    )

  return (
    <BackofficeBottomSheet
      visible={visible}
      title={text.title}
      onClose={onClose}
    >
      <FlatList
        className="shrink"
        data={sorted}
        extraData={ids}
        keyExtractor={(employee) => employee.userId}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View className="gap-4 pb-2">
            <HoursFields
              title={text.regular}
              value={regular}
              invalid={regularHours === null}
              onChange={setRegular}
            />
            <HoursFields
              title={text.special}
              value={special}
              invalid={specialHours === null}
              onChange={setSpecial}
            />
            <AppText variant="label">
              {`${text.members} (${ids.length})`}
            </AppText>
          </View>
        }
        renderItem={({ item }) => {
          const checked = ids.includes(item.userId)
          return (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={item.name}
              accessibilityState={{ checked }}
              onPress={() => toggle(item.userId)}
              className={cn(
                'min-h-11 flex-row items-center gap-3 rounded-lg px-3 py-2.5',
                checked && 'bg-accent',
              )}
            >
              <AppText numberOfLines={1} className="flex-1">
                {item.name}
              </AppText>
              <AppText variant="caption">{`ID ${item.userId}`}</AppText>
              <View className="w-5">
                {checked ? <AppIcon name="check" size={iconSize.sm} /> : null}
              </View>
            </Pressable>
          )
        }}
      />
      <AppButton
        label={messages.form.save}
        disabled={!regularHours || !specialHours}
        onPress={() => {
          if (!regularHours || !specialHours) return
          onSave({
            regular: regularHours,
            special: specialHours,
            specialIds: ids,
          })
        }}
      />
    </BackofficeBottomSheet>
  )
}

function HoursFields({
  title,
  value,
  invalid,
  onChange,
}: {
  title: string
  value: WorkHours
  invalid: boolean
  onChange: (value: WorkHours) => void
}) {
  return (
    <View className="gap-1.5">
      <AppText className="font-medium">{title}</AppText>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <AppInput
            label={text.start}
            accessibilityLabel={`${title}, ${text.start}`}
            value={value.start}
            onChangeText={(start) => onChange({ ...value, start })}
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
        </View>
        <View className="flex-1">
          <AppInput
            label={text.end}
            accessibilityLabel={`${title}, ${text.end}`}
            value={value.end}
            onChangeText={(end) => onChange({ ...value, end })}
            keyboardType="numbers-and-punctuation"
            maxLength={5}
          />
        </View>
      </View>
      {invalid ? (
        <AppText variant="caption" className="text-destructive">
          {text.invalid}
        </AppText>
      ) : null}
    </View>
  )
}
