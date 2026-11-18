import { formatAmountField } from '@/core/money/format'
import { cn } from '@/lib/cn'

import { View } from 'react-native'

import { AppText, type AppTextProps } from './app-text'
import { CopyButton } from './copy-button'
import type { RecordField } from './record-field'
import { StatusPill, TONE_TEXT } from './status-pill'

/** Талбарын утга — дүн бол тоон фонтоор. Удаан дарж хуулж болно. */
export function RecordFieldValue({
  field,
  className,
  ...rest
}: { field: RecordField } & Omit<AppTextProps, 'children'>) {
  if (field.tone && !field.amount) {
    return <StatusPill label={String(field.value)} tone={field.tone} />
  }
  const text = field.amount
    ? formatAmountField(field.amount)
    : String(field.value)

  const value = (
    <AppText
      selectable
      numeric={field.amount !== undefined}
      className={cn(
        className,
        field.tone && TONE_TEXT[field.tone],
        field.copyable && 'shrink',
      )}
      {...rest}
    >
      {text}
    </AppText>
  )
  if (!field.copyable) return value

  return (
    <View className="flex-row items-center gap-1">
      {value}
      <CopyButton value={text} />
    </View>
  )
}
