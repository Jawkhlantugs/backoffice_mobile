import { useMemo, useState } from 'react'
import { FlatList, Pressable, View } from 'react-native'

import {
  AppIcon,
  AppText,
  BackofficeBottomSheet,
  EmptyState,
  SearchInput,
} from '@/components'
import type { MenuShortcut } from '@/core/navigation/menu-view'
import { cn } from '@/lib/cn'
import { messages } from '@/lib/messages'
import { iconSize } from '@/theme/tokens'

const text = messages.favoriteMenus

/**
 * Цэсийг нэрээр нь хайж нэмэх хавтан. Дарахад нэмэгдэж/хасагдаж, хавтан
 * нээлттэй үлдэнэ — хэд хэдэн цэсийг нэг дор нэмнэ.
 */
export function AddMenuSheet({
  visible,
  shortcuts,
  isFavorite,
  onToggle,
  onClose,
}: {
  visible: boolean
  shortcuts: MenuShortcut[]
  isFavorite: (path: string) => boolean
  onToggle: (path: string) => void
  onClose: () => void
}) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    if (!needle) return shortcuts
    return shortcuts.filter(
      (item) =>
        item.label.toLowerCase().includes(needle) ||
        item.parent?.toLowerCase().includes(needle) ||
        item.group.toLowerCase().includes(needle),
    )
  }, [shortcuts, search])

  function close() {
    setSearch('')
    onClose()
  }

  return (
    <BackofficeBottomSheet visible={visible} title={text.add} onClose={close}>
      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder={text.searchPlaceholder}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.path}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <EmptyState
            icon="search"
            title={
              shortcuts.length === 0 ? text.noShortcuts : messages.nav.noResults
            }
          />
        }
        renderItem={({ item }) => {
          const added = isFavorite(item.path)
          return (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: added }}
              accessibilityLabel={item.label}
              onPress={() => onToggle(item.path)}
              className={cn(
                'min-h-14 flex-row items-center gap-3 rounded-lg px-3 py-2.5',
                added && 'bg-accent',
              )}
            >
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-muted">
                <AppIcon name={item.icon} size={iconSize.md} />
              </View>
              <View className="flex-1 gap-0.5">
                <AppText variant="body" numberOfLines={1}>
                  {item.parent ? `${item.parent} · ${item.label}` : item.label}
                </AppText>
                <AppText variant="caption" numberOfLines={1}>
                  {item.group}
                </AppText>
              </View>
              <AppIcon
                name={added ? 'checkCircle' : 'add'}
                size={iconSize.md}
                tone={added ? 'default' : 'muted'}
              />
            </Pressable>
          )
        }}
      />
    </BackofficeBottomSheet>
  )
}
