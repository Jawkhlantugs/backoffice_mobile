import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { create } from 'zustand'

import { useAttendanceDeviceStore } from '@/core/config/attendance-device-store'
import { useWorkScheduleStore } from '@/core/config/work-schedule-store'
import { useDemoStore } from '@/core/demo/demo-mode'
import { isOfficePrivileged } from '@/core/session/privileges'
import { useSessionStore } from '@/core/session/session-store'
import { attendanceRepository } from '@/data/attendance/attendance-repository'

const STALE_MS = 5 * 60_000
/** Бүтэн татахад 40+ секунд — дэлгэцээс гараад буцахад хуучнаа шууд харуулна. */
const KEEP_MS = 12 * 60 * 60_000
const KEEP_AWAKE_TAG = 'attendance-read'
const DEMO_IP = '192.168.0.10'

/** Бүх ажилтны цаг — чөлөө батлах, бүх task харахтай ижил эрх. */
export function useCanViewAttendance(): boolean {
  return useSessionStore((store) => isOfficePrivileged(store.user))
}

export function useAttendanceDevice() {
  const savedIp = useAttendanceDeviceStore((store) => store.ip)
  const setIp = useAttendanceDeviceStore((store) => store.setIp)
  const isDemo = useDemoStore((store) => store.active)

  return { ip: savedIp ?? (isDemo ? DEMO_IP : null), setIp }
}

/** Хоцролт, эрт явсан, илүү цагийг үүгээр бодно. */
export function useWorkSchedule() {
  const schedule = useWorkScheduleStore((store) => store.schedule)
  const setSchedule = useWorkScheduleStore((store) => store.setSchedule)
  return { schedule, setSchedule }
}

/** Уншилтын явц (0–1) — дэлгэц дахин нээгдсэн ч үргэлжилж буйг харуулна. */
const useReadProgress = create<{ ratio: number }>(() => ({ ratio: 0 }))

/** Төхөөрөмж огноогоор шүүж өгдөггүй — бүгдийг нэг татаад өдрийг дэлгэц сонгоно. */
export function useAttendance(ip: string | null) {
  const allowed = useCanViewAttendance()

  const ratio = useReadProgress((store) => store.ratio)

  const query = useQuery({
    queryKey: ['attendance', ip],
    queryFn: () => {
      useReadProgress.setState({ ratio: 0 })
      return attendanceRepository.read(ip ?? '', (next) =>
        useReadProgress.setState({ ratio: next }),
      )
    },
    enabled: allowed && ip !== null,
    staleTime: STALE_MS,
    gcTime: KEEP_MS,
    // Пакетын түвшинд аль хэдийн дахин оролддог (`zk-client.ts`).
    retry: false,
  })

  // iPhone 30 секундэд түгжигдвэл socket тасарч, уншилт дундаа унана.
  const reading = query.isFetching
  useEffect(() => {
    if (!reading) return
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {})
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {})
    }
  }, [reading])

  return { query, progress: reading ? ratio : null }
}
