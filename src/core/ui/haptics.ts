/**
 * Чичиргээ — native модулийг дарах үед л ачаална, хуучин build дээр чимээгүй
 * алгасна. Хүрэлтийн хариу л тул алдаа нь хэрэглэгчид хамаагүй.
 */
export function hapticPick(): void {
  import('expo-haptics')
    .then((Haptics) => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium))
    .catch(() => {})
}

/** Байр солигдох бүрд — сонгохоос зөөлөн. */
export function hapticTick(): void {
  import('expo-haptics')
    .then((Haptics) => Haptics.selectionAsync())
    .catch(() => {})
}
