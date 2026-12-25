import { demoAttendance } from '@/core/demo/demo-attendance'
import { demoMode } from '@/core/demo/demo-mode'
import { AppErrors } from '@/core/errors/app-exception'
import { logger } from '@/lib/logger'
import { messages } from '@/lib/messages'
import { attendanceDeviceService } from '@/services/attendance/attendance-device-service'
import { ZkError } from '@/services/attendance/zk-client'

import type { Attendance } from './attendance-model'

/** Backend биш — оффисын ZKTeco төхөөрөмжөөс локал сүлжээгээр шууд уншина. */
export const attendanceRepository = {
  async read(
    ip: string,
    onProgress: (ratio: number) => void,
  ): Promise<Attendance> {
    if (demoMode.isActive()) return demoAttendance()

    const text = messages.attendance.errors
    if (!attendanceDeviceService.isSupported())
      throw AppErrors.validation(text.unsupported)

    try {
      const { users, punches } = await attendanceDeviceService.read(
        ip,
        onProgress,
      )
      return { employees: users, punches }
    } catch (error) {
      logger.warn('attendance read failed', error)
      // Socket-ийн алдаа (сүлжээ тасрах, зөвшөөрөлгүй) ч холболтын асуудал.
      const reason = error instanceof ZkError ? error.reason : 'unreachable'
      throw AppErrors.validation(text[reason])
    }
  },
}
