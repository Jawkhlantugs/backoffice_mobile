import { copyToClipboard } from '@/core/ui/clipboard'
import { messages } from '@/lib/messages'

import { IconButton } from './icon-button'

/** Утгын хажууд жижиг хуулах товч — вэбийн `CopyButton`. */
export function CopyButton({ value }: { value: string }) {
  return (
    <IconButton
      icon="copy"
      label={messages.common.copy}
      size="sm"
      glass={false}
      tone="muted"
      onPress={() => void copyToClipboard(value)}
    />
  )
}
