import { requireOptionalNativeModule } from 'expo'

import {
  readSnapshot,
  ZkError,
  type ProgressListener,
  type ZkSnapshot,
} from './zk-client'

/** `modules/zk-udp` — React Native-д UDP байхгүй тул өөрийн жижиг модуль. */
type ZkUdpModule = {
  open: (host: string, port: number) => Promise<number>
  send: (id: number, data: Uint8Array) => Promise<void>
  receive: (id: number, timeoutMs: number) => Promise<Uint8Array | null>
  close: (id: number) => Promise<void>
}

const DEVICE_PORT = 4370

export const attendanceDeviceService = {
  /** Вэб болон модуль ороогүй хуучин build дээр `false`. */
  isSupported(): boolean {
    return requireOptionalNativeModule<ZkUdpModule>('ZkUdp') !== null
  },

  async read(host: string, onProgress?: ProgressListener): Promise<ZkSnapshot> {
    const udp = requireOptionalNativeModule<ZkUdpModule>('ZkUdp')
    if (!udp) throw new Error('ZkUdp native module is missing')

    const id = await udp.open(host, DEVICE_PORT).catch(() => {
      throw new ZkError('unreachable')
    })
    try {
      return await readSnapshot(
        {
          send: (bytes) => udp.send(id, bytes),
          receive: (timeoutMs) => udp.receive(id, timeoutMs),
        },
        onProgress,
      )
    } finally {
      await udp.close(id)
    }
  },
}
