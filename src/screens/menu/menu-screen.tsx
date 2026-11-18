import { useCallback, useState } from 'react'
import { Pressable, View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { useFocusEffect, useRouter } from 'expo-router'

import {
  AppHeader,
  AppIcon,
  AppText,
  EmptyState,
  Screen,
  useTabBarInset,
} from '@/components'
import { hapticPick } from '@/core/ui/haptics'
import { useDrawerToggle } from '@/core/navigation/use-drawer-toggle'
import { useFavoriteMenus } from '@/hooks/use-admin-menu'
import { messages } from '@/lib/messages'
import { iconSize, spacing } from '@/theme/tokens'

import { AddMenuSheet } from './add-menu-sheet'
import { SortableMenuGrid } from './sortable-menu-grid'

const text = messages.favoriteMenus

/**
 * "Миний цэс" — ажилтан байнга ашигладаг цэсээ өөрөө сонгож, чирж эрэмбэлнэ.
 * Бүх цэс drawer-т хэвээр; энэ таб нь хурдан нээх товчлол. Сонголт зөвхөн утсанд.
 */
export function MenuScreen() {
  const router = useRouter()
  const tabBarInset = useTabBarInset()
  const openDrawer = useDrawerToggle()
  const menus = useFavoriteMenus()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(false)
  const [dragging, setDragging] = useState(false)

  const hasFavorites = menus.favorites.length > 0
  const isEditing = editing && hasFavorites
  const stopEditing = () => setEditing(false)

  // Өөр таб руу шилжээд буцахад засах горим үлдэхгүй.
  useFocusEffect(useCallback(() => () => setEditing(false), []))

  function openAdd() {
    setEditing(false)
    setAdding(true)
  }

  return (
    <Screen edges={['top']} padded={false}>
      <View
        className="gap-1 px-4 pb-2"
        onTouchEnd={isEditing ? stopEditing : undefined}
      >
        <AppHeader
          title={messages.tabs.menu}
          subtitle={
            hasFavorites ? `${menus.favorites.length} ${text.count}` : undefined
          }
          leading={
            openDrawer
              ? {
                  icon: 'menu',
                  label: messages.nav.openMenu,
                  onPress: openDrawer,
                }
              : undefined
          }
          actions={[{ icon: 'add', label: text.add, onPress: openAdd }]}
        />
        {hasFavorites ? (
          <View className="flex-row items-center gap-1.5">
            <AppIcon
              name={isEditing ? 'info' : 'sort'}
              size={iconSize.xs}
              tone="muted"
            />
            <AppText variant="caption">
              {isEditing ? text.editHint : text.hint}
            </AppText>
          </View>
        ) : null}
      </View>

      <ScrollView
        scrollEnabled={!dragging}
        contentContainerStyle={{
          flexGrow: 1,
          // Виджет бүр `p-1.5` — нийлээд дэлгэцийн ирмэгээс 16pt.
          padding: spacing.md - spacing.xs / 2,
          paddingBottom: tabBarInset,
        }}
      >
        {/* Засах горимд хоосон хэсэгт дарахад дуусна (iOS нүүр дэлгэц шиг). */}
        <Pressable
          accessible={false}
          disabled={!isEditing}
          onPress={stopEditing}
          className="flex-1"
        >
          {hasFavorites ? (
            <SortableMenuGrid
              items={menus.favorites}
              editing={isEditing}
              onOpen={(item) =>
                isEditing ? stopEditing() : router.push(item.route)
              }
              onLift={() => {
                hapticPick()
                setDragging(true)
                setEditing(true)
              }}
              onDragEnd={(paths) => {
                setDragging(false)
                menus.reorder(paths)
              }}
              onRemove={menus.remove}
              onAdd={openAdd}
            />
          ) : (
            <EmptyState
              icon="modules"
              title={text.emptyTitle}
              description={text.emptyHint}
              action={{ label: text.add, onPress: openAdd }}
            />
          )}
        </Pressable>
      </ScrollView>

      <AddMenuSheet
        visible={adding}
        shortcuts={menus.shortcuts}
        isFavorite={menus.isFavorite}
        onToggle={(path) =>
          menus.isFavorite(path) ? menus.remove(path) : menus.add(path)
        }
        onClose={() => setAdding(false)}
      />
    </Screen>
  )
}
