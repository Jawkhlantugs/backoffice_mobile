import { Pressable, View } from 'react-native'

import { AppIcon, AppText } from '@/components'
import { messages } from '@/lib/messages'
import { iconSize } from '@/theme/tokens'

/** Торын төгсгөлийн тасархай "+" нүд — нэмэх нь дээд товчноос гадна эндээс ч. */
export function AddMenuTile({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={messages.favoriteMenus.add}
      onPress={onPress}
      className="flex-1 items-center gap-2.5 rounded-3xl border border-dashed border-border-strong pt-4 active:bg-accent"
    >
      <View className="h-12 w-12 items-center justify-center rounded-2xl border border-dashed border-border-strong">
        <AppIcon name="add" size={iconSize.xl} tone="muted" />
      </View>
      <AppText variant="caption" className="text-center">
        {messages.favoriteMenus.addTile}
      </AppText>
    </Pressable>
  )
}
