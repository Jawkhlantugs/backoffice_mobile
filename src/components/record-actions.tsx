import { Fragment, useState, type ReactNode } from 'react'
import { View } from 'react-native'

import { toast } from '@/core/ui/toast-store'
import { messages } from '@/lib/messages'

import { AppButton } from './app-button'
import type { AppIconName } from './app-icon'
import { ConfirmSheet, type ConfirmSheetProps } from './confirm-sheet'

export type RecordActionSheetProps = {
  visible: boolean
  onConfirm: (value: string) => Promise<void>
  onCancel: () => void
}

type RecordActionConfirm =
  | {
      confirm: Pick<
        ConfirmSheetProps,
        'title' | 'description' | 'reason' | 'confirmLabel'
      >
      renderSheet?: undefined
    }
  | {
      confirm?: undefined
      /** Нэг талбарт шалтгаан хүрэлцэхгүй бол ConfirmSheet-ийн оронд гарна. */
      renderSheet: (props: RecordActionSheetProps) => ReactNode
    }

export type RecordAction = RecordActionConfirm & {
  key: string
  label: string
  icon?: AppIconName
  /** Мөнгө буцаах, хориг тавих гэх мэт — Батлах товч улаан болно. */
  destructive?: boolean
  /** Статусаас шалтгаалж харагдахгүй байх үед. */
  hidden?: boolean
  /** `reason` эсвэл `renderSheet` өгсөн бол бөглөсөн текст ирнэ. */
  run: (reason?: string) => Promise<unknown>
}

/**
 * Бичлэг дээрх үйлдлийн товчнууд + нэг ConfirmSheet. Үйлдэл бүр заавал
 * баталгаажуулалттай (§1.5). Алдаа гарвал (toast нь MutationCache-аас) sheet
 * нээлттэй үлдэж, бичсэн шалтгаан арилахгүй — шууд дахин оролдоно.
 */
export function RecordActions({ actions }: { actions: RecordAction[] }) {
  const [activeKey, setActiveKey] = useState<string | null>(null)

  const visible = actions.filter((action) => !action.hidden)
  if (visible.length === 0) return null

  const active = visible.find((action) => action.key === activeKey)
  const confirm = active?.confirm

  const close = () => setActiveKey(null)
  const runAction = async (action: RecordAction, value?: string) => {
    await action.run(value)
    toast.success(messages.common.done)
    close()
  }

  return (
    <>
      <View className="flex-row flex-wrap gap-2">
        {visible.map((action) => (
          <AppButton
            key={action.key}
            label={action.label}
            icon={action.icon}
            variant="secondary"
            size="md"
            className="min-w-[45%] flex-1"
            onPress={() => setActiveKey(action.key)}
          />
        ))}
      </View>

      <ConfirmSheet
        visible={confirm !== undefined}
        title={confirm?.title ?? ''}
        description={confirm?.description ?? ''}
        reason={confirm?.reason}
        confirmLabel={confirm?.confirmLabel ?? active?.label}
        destructive={active?.destructive}
        onCancel={close}
        onConfirm={async (reason) => {
          if (active) await runAction(active, reason)
        }}
      />

      {/* Хаагдах хөдөлгөөн нь харагдахын тулд идэвхгүй үед ч mount хэвээр. */}
      {visible.map((action) =>
        action.renderSheet ? (
          <Fragment key={action.key}>
            {action.renderSheet({
              visible: action.key === activeKey,
              onCancel: close,
              onConfirm: (value) => runAction(action, value),
            })}
          </Fragment>
        ) : null,
      )}
    </>
  )
}
