import { messages } from '@/lib/messages'

import { toast } from './toast-store'

/**
 * Native модулийг дарах үед л ачаална — хуучин build дээр (модуль суугаагүй)
 * жагсаалт бүхэлдээ унахгүй, зөвхөн хуулах товч алдааны toast өгнө.
 */
export async function copyToClipboard(text: string): Promise<void> {
  try {
    const Clipboard = await import('expo-clipboard')
    await Clipboard.setStringAsync(text)
    toast.success(messages.common.copied)
  } catch {
    toast.error(messages.common.copyFailed)
  }
}
