import AsyncStorage from '@react-native-async-storage/async-storage'

import { useFavoriteMenuStore } from '../favorite-menu-store'

describe('favorite menu store', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    useFavoriteMenuStore.setState({ paths: [] })
  })

  it('нэмсэн дарааллаар хадгалж, давхар нэмэхгүй, хасна', async () => {
    const { add, remove } = useFavoriteMenuStore.getState()
    add('/a')
    add('/b')
    add('/a')
    remove('/b')

    expect(useFavoriteMenuStore.getState().paths).toEqual(['/a'])
    await new Promise<void>((resolve) => setImmediate(() => resolve()))
    expect(await AsyncStorage.getItem('favorite-menus')).toBe('["/a"]')
  })

  it('чирсэн дарааллыг авч, харагдахгүй цэсийг төгсгөлд үлдээнэ', () => {
    useFavoriteMenuStore.setState({ paths: ['/a', '/hidden', '/b'] })
    useFavoriteMenuStore.getState().reorder(['/b', '/a'])
    expect(useFavoriteMenuStore.getState().paths).toEqual([
      '/b',
      '/a',
      '/hidden',
    ])
  })

  it('эвдэрсэн утгыг хоосон гэж сэргээнэ', async () => {
    await AsyncStorage.setItem('favorite-menus', '{oops')
    await useFavoriteMenuStore.getState().restore()
    expect(useFavoriteMenuStore.getState().paths).toEqual([])

    await AsyncStorage.setItem('favorite-menus', '["/x", 3]')
    await useFavoriteMenuStore.getState().restore()
    expect(useFavoriteMenuStore.getState().paths).toEqual(['/x'])
  })
})
