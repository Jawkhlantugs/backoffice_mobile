/**
 * "Миний цэс"-ийн торын геометр. UI thread дээр (чирэх үед) ч, JS дээр ч
 * дуудагдах тул функц бүр `worklet`.
 */
export const GRID_COLUMNS = 3

/** Дүрс + хоёр мөр нэр + эцгийн нэр багтах өндөр. */
export const TILE_HEIGHT = 136

export function slotOffset(
  index: number,
  tileWidth: number,
): { x: number; y: number } {
  'worklet'
  return {
    x: (index % GRID_COLUMNS) * tileWidth,
    y: Math.floor(index / GRID_COLUMNS) * TILE_HEIGHT,
  }
}

/** Чирж буй виджетийн зүүн дээд булангийн байрлалд хамгийн ойр нүд. */
export function slotAt(
  x: number,
  y: number,
  tileWidth: number,
  count: number,
): number {
  'worklet'
  const column = Math.min(
    Math.max(Math.round(x / tileWidth), 0),
    GRID_COLUMNS - 1,
  )
  const row = Math.max(Math.round(y / TILE_HEIGHT), 0)
  return Math.min(row * GRID_COLUMNS + column, count - 1)
}

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  'worklet'
  const next = list.slice()
  const [item] = next.splice(from, 1)
  if (item !== undefined) next.splice(to, 0, item)
  return next
}

export function gridHeight(count: number): number {
  'worklet'
  return Math.ceil(count / GRID_COLUMNS) * TILE_HEIGHT
}
