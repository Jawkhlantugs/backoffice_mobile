import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'

/**
 * Ирцийн төхөөрөмжийн IP — тохиргоо, хувийн мэдээлэл биш (§11.4). Уншсан
 * цагийн бүртгэл өөрөө дискэнд хэзээ ч хадгалагдахгүй.
 */
const STORAGE_KEY = 'attendance-device-ip'

type AttendanceDeviceState = {
  ip: string | null
  restore: () => Promise<void>
  setIp: (ip: string) => void
}

export const useAttendanceDeviceStore = create<AttendanceDeviceState>(
  (set) => ({
    ip: null,
    restore: async () => {
      try {
        set({ ip: await AsyncStorage.getItem(STORAGE_KEY) })
      } catch {
        // Уншигдахгүй бол дахин оруулна.
      }
    },
    setIp: (ip) => {
      set({ ip })
      // Хадгалагдаагүй ч энэ session-д хэвээр.
      AsyncStorage.setItem(STORAGE_KEY, ip).catch(() => {})
    },
  }),
)
