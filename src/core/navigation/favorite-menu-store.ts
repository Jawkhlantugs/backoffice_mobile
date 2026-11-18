import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'

/**
 * Цэс табын "миний цэс" — вэбийн цэсний `path`-ийн жагсаалт. Backend-д биш,
 * зөвхөн энэ утсанд: UI тохиргоо, хувийн мэдээлэл биш (§11.4). Эрх нь
 * хасагдсан цэс харуулахдаа шүүгдэнэ (`useFavoriteMenus`).
 */
const STORAGE_KEY = 'favorite-menus'

type FavoriteMenuState = {
  paths: readonly string[]
  restore: () => Promise<void>
  add: (path: string) => void
  remove: (path: string) => void
  /** Чирж зөөсний дараах шинэ дараалал. */
  reorder: (paths: readonly string[]) => void
}

function parse(raw: string | null): string[] {
  if (!raw) return []
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : []
  } catch {
    return []
  }
}

function persist(paths: readonly string[]) {
  // Хадгалагдаагүй ч энэ session-д сонголт хэвээр.
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(paths)).catch(() => {})
}

export const useFavoriteMenuStore = create<FavoriteMenuState>((set, get) => ({
  paths: [],
  restore: async () => {
    let stored: string | null = null
    try {
      stored = await AsyncStorage.getItem(STORAGE_KEY)
    } catch {
      // Уншигдахгүй бол хоосон — дахин нэмж болно.
    }
    set({ paths: parse(stored) })
  },
  add: (path) => {
    if (get().paths.includes(path)) return
    const paths = [...get().paths, path]
    set({ paths })
    persist(paths)
  },
  remove: (path) => {
    const paths = get().paths.filter((item) => item !== path)
    set({ paths })
    persist(paths)
  },
  reorder: (next) => {
    // Харагдахгүй (эрх нь хасагдсан) цэс дарааллын төгсгөлд хадгалагдана.
    const rest = get().paths.filter((path) => !next.includes(path))
    const paths = [...next, ...rest]
    set({ paths })
    persist(paths)
  },
}))
