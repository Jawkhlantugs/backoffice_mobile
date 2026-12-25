import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'

import {
  DEFAULT_SCHEDULE,
  parseSchedule,
  type WorkSchedule,
} from '@/data/attendance/work-schedule'

/** Ажлын цагийн тохиргоо: цаг ба төхөөрөмжийн ID. Нэр, ирц хадгалахгүй. */
const STORAGE_KEY = 'attendance-work-schedule'

type WorkScheduleState = {
  schedule: WorkSchedule
  restore: () => Promise<void>
  setSchedule: (schedule: WorkSchedule) => void
}

export const useWorkScheduleStore = create<WorkScheduleState>((set) => ({
  schedule: DEFAULT_SCHEDULE,
  restore: async () => {
    try {
      const stored = parseSchedule(await AsyncStorage.getItem(STORAGE_KEY))
      if (stored) set({ schedule: stored })
    } catch {
      // Уншигдахгүй бол анхны цагаар бодно.
    }
  },
  setSchedule: (schedule) => {
    set({ schedule })
    // Хадгалагдаагүй ч энэ session-д хэвээр.
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(schedule)).catch(() => {})
  },
}))
