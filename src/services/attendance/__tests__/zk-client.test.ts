import { readSnapshot, type UdpSocket } from '../zk-client'
import {
  decodePacket,
  defaultCommKey,
  encodePacket,
  INITIAL_REPLY_ID,
} from '../zk-packet'

const SESSION = 4321
const bytes = (value: string) => new TextEncoder().encode(value)

function record(
  size: number,
  write: (view: DataView, raw: Uint8Array) => void,
) {
  const raw = new Uint8Array(size)
  write(new DataView(raw.buffer), raw)
  return raw
}

function table(records: Uint8Array[]): Uint8Array {
  const body = records.flatMap((item) => [...item])
  return record(4 + body.length, (view, raw) => {
    view.setUint32(0, body.length, true)
    raw.set(body, 4)
  })
}

const user = (uid: number, id: string, name: string) =>
  record(72, (view, raw) => {
    view.setUint16(0, uid, true)
    raw.set(bytes('secret'), 3)
    raw.set(bytes(name).subarray(0, 24), 11)
    raw.set(bytes(id), 48)
  })

/** 2026-12-25 09:05:07 — төхөөрөмжийн кодчилол. */
const TIME = ((26 * 12 + 11) * 31 + 24) * 86_400 + 9 * 3600 + 5 * 60 + 7

const punch = (id: string) =>
  record(40, (view, raw) => {
    raw.set(bytes(id), 2)
    view.setUint32(27, TIME, true)
  })

/** Протоколын загвар төхөөрөмж. `drop` нь дугаараар нь хариуг алдагдуулна. */
function fakeDevice(options: {
  users: Uint8Array[]
  punches: Uint8Array[]
  drop?: number[]
  /** `open` — түлхүүр 0-г авна, `locked` — жинхэнэ нууц үгтэй. */
  auth?: 'open' | 'locked'
  corrupted?: boolean
}) {
  const commands: number[] = []
  const inbox: Uint8Array[] = []
  let sent = 0
  let buffer = new Uint8Array(0)
  let logReads = 0

  function reply(command: number, data = new Uint8Array(0)) {
    sent += 1
    if (options.drop?.includes(sent)) return
    inbox.push(encodePacket({ command, sessionId: SESSION, replyId: 0, data }))
  }

  const socket: UdpSocket = {
    receive: async () => inbox.shift() ?? null,
    send: async (raw) => {
      const packet = decodePacket(raw)
      if (!packet) return
      const view = new DataView(
        packet.data.buffer,
        packet.data.byteOffset,
        packet.data.byteLength,
      )
      commands.push(packet.command)
      if (packet.command === 1000) reply(options.auth ? 2005 : 2000)
      if (packet.command === 1000) logReads = 0
      if (packet.command === 1102) reply(options.auth === 'open' ? 2000 : 2005)
      if (packet.command === 1502) reply(2000)
      if (packet.command === 50) {
        reply(
          2000,
          record(80, (sizes) => {
            sizes.setInt32(16, options.users.length, true)
            sizes.setInt32(32, options.punches.length, true)
          }),
        )
      }
      if (packet.command === 1503) {
        const isUsers = view.getInt16(1, true) === 9
        buffer = Uint8Array.from(
          table(isUsers ? options.users : options.punches),
        )
        // Жинхэнэ төхөөрөмж нэг холболтод дахин уншихад хог өгдөг.
        if (!isUsers) logReads += 1
        if (logReads > 1 || options.corrupted) buffer.fill(255, 4)
        reply(
          2000,
          record(9, (size) => size.setUint32(1, buffer.length, true)),
        )
      }
      if (packet.command === 1504) {
        const start = view.getInt32(0, true)
        const part = buffer.subarray(start, start + view.getInt32(4, true))
        reply(1500)
        for (let at = 0; at < part.length; at += 1024)
          reply(1501, part.slice(at, at + 1024))
        reply(2000)
      }
    },
  }
  return { socket, commands }
}

const users = [user(1, '101', 'Бат'), user(2, '102', '')]
const manyPunches = Array.from({ length: 1000 }, () => punch('101'))

describe('encodePacket', () => {
  it('CONNECT пакет pyzk-ийнхтэй байтаар ижил', () => {
    const packet = encodePacket({
      command: 1000,
      sessionId: 0,
      replyId: INITIAL_REPLY_ID,
      data: new Uint8Array(0),
    })

    expect([...packet]).toEqual([0xe8, 0x03, 0x17, 0xfc, 0, 0, 0, 0])
  })
})

describe('defaultCommKey', () => {
  it('pyzk-ийн make_commkey(0, 4321)-тэй ижил', () => {
    expect([...defaultCommKey(4321)]).toEqual([97, 125, 50, 105])
  })
})

describe('readSnapshot', () => {
  it('нууц үггүй ч нэвтрэлт шаарддаг төхөөрөмжөөс уншина', async () => {
    const { socket, commands } = fakeDevice({
      users,
      punches: [punch('101')],
      auth: 'open',
    })

    expect((await readSnapshot(socket)).punches).toHaveLength(1)
    expect(commands.slice(0, 3)).toEqual([1000, 1102, 50])
  })

  it('хэрэглэгч, бүртгэлийг задална; нууц үг гарахгүй', async () => {
    const { socket } = fakeDevice({ users, punches: [punch('101')] })

    expect(await readSnapshot(socket)).toEqual({
      users: [
        { userId: '101', name: 'Бат' },
        { userId: '102', name: 'ID 102' },
      ],
      punches: [{ userId: '101', date: '2026-12-25', time: '09:05:07' }],
    })
  })

  it('24 байтад таслагдсан кирилл нэр эвдэрсэн тэмдэгтгүй', async () => {
    const { socket } = fakeDevice({
      users: [user(1, '1', 'аОюунчимэгболормаа')],
      punches: [],
    })

    const { users: parsed } = await readSnapshot(socket)
    expect(parsed[0]?.name).toBe('аОюунчимэгбо')
  })

  it('пакет алдагдвал шинэ холболтоор уншина — буруу цаг гарахгүй', async () => {
    const { socket, commands } = fakeDevice({
      users,
      punches: manyPunches,
      drop: [30],
    })

    const { punches } = await readSnapshot(socket)
    expect(punches).toHaveLength(1000)
    expect(punches.every((item) => item.time === '09:05:07')).toBe(true)
    expect(commands.filter((command) => command === 1000)).toHaveLength(2)
  })

  it('хог дата ирвэл цаг болгож харуулахгүй — unstable', async () => {
    const { socket } = fakeDevice({
      users: [],
      punches: manyPunches,
      corrupted: true,
    })

    await expect(readSnapshot(socket)).rejects.toMatchObject({
      reason: 'unstable',
    })
  })

  it('явц 0-ээс өсөж мэдэгдэнэ', async () => {
    const { socket } = fakeDevice({ users, punches: manyPunches })
    const ratios: number[] = []

    await readSnapshot(socket, (ratio) => ratios.push(ratio))
    expect(ratios).toHaveLength(3)
    expect(ratios[0]).toBe(0)
    expect(ratios).toEqual([...ratios].sort((left, right) => left - right))
  })

  it('зөвхөн унших команд явуулж, төгсгөлд нь салгана', async () => {
    const { socket, commands } = fakeDevice({ users, punches: manyPunches })

    await readSnapshot(socket)
    expect(new Set(commands)).toEqual(
      new Set([1000, 50, 1503, 1504, 1502, 1001]),
    )
    expect(commands.at(-1)).toBe(1001)
  })

  it('хариугүй төхөөрөмж — unreachable', async () => {
    const silent: UdpSocket = {
      send: async () => {},
      receive: async () => null,
    }

    await expect(readSnapshot(silent)).rejects.toMatchObject({
      reason: 'unreachable',
    })
  })

  it('нууц үгтэй төхөөрөмж — passwordProtected', async () => {
    const { socket } = fakeDevice({ users, punches: [], auth: 'locked' })

    await expect(readSnapshot(socket)).rejects.toMatchObject({
      reason: 'passwordProtected',
    })
  })
})
