import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  cancelAnimation,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

import { IconButton } from '@/components'
import { hapticTick } from '@/core/ui/haptics'
import type { MenuShortcut } from '@/core/navigation/menu-view'
import { messages } from '@/lib/messages'
import { duration } from '@/theme/tokens'

import { FavoriteMenuTile } from './favorite-menu-tile'
import { moveItem, slotAt, slotOffset, TILE_HEIGHT } from './menu-grid-layout'

/** iOS нүүр дэлгэцтэй ойролцоо — богино даралт нь нээх, удаан нь чирэх. */
const LONG_PRESS_MS = 300
const LIFT_SCALE = 1.08
/** Засах горимын чичиргээний өнцөг (градус). */
const WIGGLE_DEG = 1.6
const SPRING = { damping: 18, stiffness: 220 }
/** Чирж буй виджет бусдын дээр. */
const LIFTED_Z = 10

/**
 * Чирж зөөгддөг виджет. Дараалал нь `order` (UI thread) — чирэх явцад бусад
 * виджет шинэ нүд рүүгээ гулсана; суллахад л JS руу (`onDragEnd`) мэдэгдэнэ.
 */
export function SortableMenuTile({
  item,
  order,
  tileWidth,
  editing,
  phase,
  onOpen,
  onLift,
  onDragEnd,
  onRemove,
}: {
  item: MenuShortcut
  order: SharedValue<string[]>
  tileWidth: number
  editing: boolean
  /** Хөрш виджетүүд эсрэг чиглэлд чичирнэ — илүү байгалийн. */
  phase: 1 | -1
  onOpen: () => void
  onLift: () => void
  onDragEnd: (paths: string[]) => void
  onRemove: () => void
}) {
  const path = item.path
  const [lifted, setLifted] = useState(false)
  const dragging = useSharedValue(false)
  const x = useSharedValue(0)
  const y = useSharedValue(0)
  const startX = useSharedValue(0)
  const startY = useSharedValue(0)
  const wiggle = useSharedValue(0)

  useAnimatedReaction(
    () => order.get().indexOf(path),
    (slot, previous) => {
      if (slot < 0 || dragging.get()) return
      const target = slotOffset(slot, tileWidth)
      if (previous === null) {
        x.set(target.x)
        y.set(target.y)
        return
      }
      x.set(withSpring(target.x, SPRING))
      y.set(withSpring(target.y, SPRING))
    },
    [tileWidth],
  )

  useEffect(() => {
    if (editing) {
      wiggle.set(
        withRepeat(
          withSequence(
            withTiming(phase, { duration: duration.fast }),
            withTiming(-phase, { duration: duration.fast }),
          ),
          -1,
          true,
        ),
      )
    } else {
      cancelAnimation(wiggle)
      wiggle.set(withTiming(0, { duration: duration.fast }))
    }
  }, [editing, phase, wiggle])

  const pan = Gesture.Pan()
    .activateAfterLongPress(LONG_PRESS_MS)
    .onStart(() => {
      dragging.set(true)
      startX.set(x.get())
      startY.set(y.get())
      scheduleOnRN(setLifted, true)
      scheduleOnRN(onLift)
    })
    .onUpdate((event) => {
      x.set(startX.get() + event.translationX)
      y.set(startY.get() + event.translationY)
      const from = order.get().indexOf(path)
      const to = slotAt(x.get(), y.get(), tileWidth, order.get().length)
      if (from >= 0 && to !== from) {
        order.set(moveItem(order.get(), from, to))
        scheduleOnRN(hapticTick)
      }
    })
    .onFinalize(() => {
      if (!dragging.get()) return
      dragging.set(false)
      const target = slotOffset(order.get().indexOf(path), tileWidth)
      x.set(withSpring(target.x, SPRING))
      y.set(withSpring(target.y, SPRING))
      scheduleOnRN(setLifted, false)
      scheduleOnRN(onDragEnd, order.get())
    })

  const tap = Gesture.Tap().onEnd((_event, success) => {
    if (success) scheduleOnRN(onOpen)
  })

  const animated = useAnimatedStyle(() => ({
    zIndex: dragging.get() ? LIFTED_Z : 0,
    transform: [
      { translateX: x.get() },
      { translateY: y.get() },
      { scale: withSpring(dragging.get() ? LIFT_SCALE : 1, SPRING) },
      { rotate: `${dragging.get() ? 0 : wiggle.get() * WIGGLE_DEG}deg` },
    ],
  }))

  return (
    <Animated.View
      style={[styles.tile, { width: tileWidth }, animated]}
      accessibilityRole="button"
      accessibilityLabel={item.label}
      accessibilityHint={messages.favoriteMenus.hint}
    >
      <GestureDetector gesture={Gesture.Race(pan, tap)}>
        <View className="flex-1 p-1.5">
          <FavoriteMenuTile
            label={item.label}
            parent={item.parent}
            icon={item.icon}
            lifted={lifted}
          />
        </View>
      </GestureDetector>

      {editing && !lifted ? (
        <View className="absolute left-0 top-0">
          <IconButton
            icon="close"
            label={`${messages.favoriteMenus.remove}: ${item.label}`}
            size="sm"
            onPress={onRemove}
          />
        </View>
      ) : null}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  tile: { position: 'absolute', left: 0, top: 0, height: TILE_HEIGHT },
})
