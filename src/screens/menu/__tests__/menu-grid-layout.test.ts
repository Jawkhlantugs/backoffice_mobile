import {
  gridHeight,
  moveItem,
  slotAt,
  slotOffset,
  TILE_HEIGHT,
} from '../menu-grid-layout'

describe('menu grid layout', () => {
  it('нүдний байрлал 3 баганаар', () => {
    expect(slotOffset(4, 100)).toEqual({ x: 100, y: TILE_HEIGHT })
  })

  it('хамгийн ойр нүд, хязгаараас гарвал сүүлийнх', () => {
    expect(slotAt(140, 10, 100, 5)).toBe(1)
    expect(slotAt(-50, -50, 100, 5)).toBe(0)
    expect(slotAt(250, TILE_HEIGHT * 3, 100, 5)).toBe(4)
  })

  it('элементийг шинэ байр руу зөөнө', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a'])
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b'])
  })

  it('мөрийн тоогоор өндөр', () => {
    expect(gridHeight(4)).toBe(TILE_HEIGHT * 2)
  })
})
