import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'

import type { MenuShortcut } from '@/core/navigation/menu-view'

import { AddMenuTile } from './add-menu-tile'
import {
  GRID_COLUMNS,
  gridHeight,
  slotOffset,
  TILE_HEIGHT,
} from './menu-grid-layout'
import { SortableMenuTile } from './sortable-menu-tile'

/**
 * Виджетүүд absolute байрлалтай — чирэх үед layout дахин тооцохгүй, зөвхөн
 * transform хөдөлнө. Засах горимоос гадна төгсгөлд нь "+" нүд.
 */
export function SortableMenuGrid({
  items,
  editing,
  onOpen,
  onLift,
  onDragEnd,
  onRemove,
  onAdd,
}: {
  items: MenuShortcut[]
  editing: boolean
  onOpen: (item: MenuShortcut) => void
  onLift: () => void
  onDragEnd: (paths: string[]) => void
  onRemove: (path: string) => void
  onAdd: () => void
}) {
  const [width, setWidth] = useState(0)
  const paths = items.map((item) => item.path)
  const orderKey = paths.join('\n')
  const order = useSharedValue(paths)

  // `items` нь render бүрд шинэ массив — агуулга өөрчлөгдсөн үед л (нэмэх,
  // хасах, чирэлт дууссан) дарааллыг шинэчилнэ, чирэх явцад биш.
  useEffect(() => {
    order.set(orderKey ? orderKey.split('\n') : [])
  }, [orderKey, order])

  const tileWidth = width / GRID_COLUMNS
  const slots = items.length + (editing ? 0 : 1)
  const addSlot = slotOffset(items.length, tileWidth)

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={{ height: gridHeight(slots) }}
    >
      {width > 0
        ? items.map((item, index) => (
            <SortableMenuTile
              key={item.path}
              item={item}
              order={order}
              tileWidth={tileWidth}
              editing={editing}
              phase={index % 2 === 0 ? 1 : -1}
              onOpen={() => onOpen(item)}
              onLift={onLift}
              onDragEnd={onDragEnd}
              onRemove={() => onRemove(item.path)}
            />
          ))
        : null}

      {width > 0 && !editing ? (
        <View
          className="absolute p-1.5"
          style={{
            left: addSlot.x,
            top: addSlot.y,
            width: tileWidth,
            height: TILE_HEIGHT,
          }}
        >
          <AddMenuTile onPress={onAdd} />
        </View>
      ) : null}
    </View>
  )
}
