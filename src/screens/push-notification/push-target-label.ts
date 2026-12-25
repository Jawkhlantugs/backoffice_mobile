import { messages } from '@/lib/messages'

/** Вэбийн `PUSH_NOTIFICATION_TARGET_OPTIONS` — бүтээгдэхүүний нэр, орчуулахгүй. */
const TARGET_LABELS = new Map<string, string>([
  ['convert', 'Convert'],
  ['otc', 'OTC'],
  ['buy_now', 'Buy Now'],
  ['button_game', 'iPhone 18 (Button game)'],
  ['staking', 'Staking'],
  ['reward', 'Rewards Hub'],
  ['spot_statement', 'Spot Statement'],
])

export function pushTargetLabel(target: string | undefined): string {
  if (!target) return messages.pushNotifications.detail.targetDefault
  return TARGET_LABELS.get(target) ?? target
}
