import { useState } from 'react'

import {
  AppButton,
  AppInput,
  AppText,
  BackofficeBottomSheet,
} from '@/components'
import { isLanAddress } from '@/data/attendance/attendance-model'
import { messages } from '@/lib/messages'

const text = messages.attendance.device

/** Төхөөрөмжийн IP оруулах хавтан. Нээгдэх бүрд `key`-ээр шинээр эхэлнэ. */
export function AttendanceDeviceSheet({
  visible,
  ip,
  onClose,
  onSave,
}: {
  visible: boolean
  ip: string | null
  onClose: () => void
  onSave: (ip: string) => void
}) {
  const [draft, setDraft] = useState(ip ?? '')
  const [invalid, setInvalid] = useState(false)

  function handleSave() {
    // iOS-ийн тоон гар бүс нутгаас хамаарч цэгийн оронд таслал өгдөг.
    const next = draft.trim().replace(/,/g, '.')
    if (!isLanAddress(next)) {
      setInvalid(true)
      return
    }
    onSave(next)
  }

  return (
    <BackofficeBottomSheet
      visible={visible}
      title={text.title}
      onClose={onClose}
    >
      <AppInput
        label={text.ip}
        placeholder="192.168.1.10"
        value={draft}
        onChangeText={(value) => {
          setDraft(value)
          setInvalid(false)
        }}
        keyboardType="decimal-pad"
        autoCorrect={false}
        error={invalid ? text.invalidIp : undefined}
      />
      <AppText variant="caption">{text.hint}</AppText>
      <AppButton label={text.save} onPress={handleSave} />
    </BackofficeBottomSheet>
  )
}
