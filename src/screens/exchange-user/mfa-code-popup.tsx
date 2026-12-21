import { useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'

import { AppButton, AppInput, AppText } from '@/components'
import { messages, translateUnknownError } from '@/lib/messages'
import { useAppColors } from '@/theme/use-theme'

const text = messages.users.mfa
const CODE_LENGTH = 6

// Дээд хэсэгт тогтмол: keyboard нээлттэй үед mount хийсэн KeyboardAvoider
// өндрийг нь мэдэхгүй тул голлуулбал товч keyboard-ын ард орно.
const styles = StyleSheet.create({ card: { top: '20%' } })

/**
 * Вэбийн `StepUpMfaDialog` — 6 орон бүрдмэгц өөрөө илгээнэ. Өөрийн Modal-гүй:
 * давхар Modal зэрэг хаагдахад iOS доод талынхыг нь үлдээж дэлгэц гацаана.
 * `BackofficeBottomSheet`-ийн `overlay`-д өгнө.
 */
export function MfaCodePopup({
  description,
  onSubmit,
  onCancel,
}: {
  description: string
  onSubmit: (code: string) => Promise<void>
  onCancel: () => void
}) {
  const { colors } = useAppColors()
  const [code, setCode] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  // State дараагийн render хүртэл хуучин — автомат илгээлт давхардахаас хамгаална.
  const sending = useRef(false)

  async function submit(value: string) {
    if (sending.current) return
    sending.current = true
    setBusy(true)
    setError(undefined)
    try {
      await onSubmit(value)
    } catch (failure) {
      // TOTP код нэг л удаа хүчинтэй — дахин оролдоход шинийг оруулна.
      setCode('')
      setError(translateUnknownError(failure))
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  function change(value: string) {
    if (sending.current) return
    const digits = value.replace(/\D/g, '')
    setCode(digits)
    if (digits.length === CODE_LENGTH) void submit(digits)
  }

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
      accessibilityViewIsModal
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onCancel}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={messages.common.close}
      />
      {/* Хатуу дэвсгэр: glass бол ард нь байгаа хавтангийн текст нэвт харагдана. */}
      <View
        style={styles.card}
        className="absolute inset-x-5 gap-4 rounded-3xl border border-border bg-elevated p-5"
      >
        <View className="gap-1">
          <AppText variant="title">{text.title}</AppText>
          <AppText variant="body" className="text-muted-foreground">
            {description}
          </AppText>
        </View>

        <AppInput
          accessibilityLabel={text.code}
          placeholder={text.placeholder}
          value={code}
          onChangeText={change}
          error={error}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH}
          autoFocus
          className="text-center"
        />

        <View className="flex-row gap-3">
          <View className="flex-1">
            <AppButton
              label={messages.common.cancel}
              variant="secondary"
              disabled={busy}
              onPress={onCancel}
            />
          </View>
          <View className="flex-1">
            <AppButton
              label={messages.common.confirm}
              loading={busy}
              disabled={code.length !== CODE_LENGTH}
              onPress={() => submit(code)}
            />
          </View>
        </View>
      </View>
    </View>
  )
}
