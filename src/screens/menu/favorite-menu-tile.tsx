import { View } from 'react-native'

import { AppIcon, AppText, GlassSurface, type AppIconName } from '@/components'
import { cn } from '@/lib/cn'
import { iconSize } from '@/theme/tokens'

/** "Миний цэс"-ийн нэг виджетийн харагдац — хөдөлгөөн нь `SortableMenuTile`-д. */
export function FavoriteMenuTile({
  label,
  parent,
  icon,
  lifted,
}: {
  label: string
  /** Дэд цэс бол эцгийн нэр — ижил нэртэй виджетийг ялгана. */
  parent?: string
  icon: AppIconName
  /** Чирж байх үед — сүүдэртэй, хүрээ тод. */
  lifted: boolean
}) {
  return (
    <GlassSurface
      interactive
      fallbackClassName={cn(
        'border bg-card',
        lifted ? 'border-border-strong shadow-lg' : 'border-border',
      )}
      className="flex-1 items-center gap-2.5 rounded-3xl px-3 pt-4"
    >
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-muted">
        <AppIcon name={icon} size={iconSize.xl} tone="default" />
      </View>
      <View className="items-center gap-0.5">
        <AppText
          variant="caption"
          numberOfLines={2}
          className="text-center font-medium text-foreground"
        >
          {label}
        </AppText>
        {parent ? (
          <AppText variant="tiny" numberOfLines={1} className="text-center">
            {parent}
          </AppText>
        ) : null}
      </View>
    </GlassSurface>
  )
}
