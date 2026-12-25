import {
  decodePacket,
  defaultCommKey,
  encodePacket,
  INITIAL_REPLY_ID,
  viewOf,
  type ZkPacket,
} from './zk-packet'
import {
  looksCorrupted,
  parsePunches,
  parseUsers,
  type ZkPunch,
  type ZkUser,
} from './zk-records'

/** Зөвхөн унших командууд. Цаг тохируулах, түгжих, устгах команд нэмэхгүй. */
const COMMAND = {
  attendanceLog: 13,
  users: 9,
  sizes: 50,
  connect: 1000,
  exit: 1001,
  auth: 1102,
  prepareData: 1500,
  data: 1501,
  freeData: 1502,
  prepareBuffer: 1503,
  readBuffer: 1504,
  ok: 2000,
  unauthorized: 2005,
} as const

const USER_TABLE = 5
const CHUNK_SIZE = 16 * 1024
const MAX_TABLE_SIZE = 32 * 1024 * 1024
const ATTEMPTS = 3
const REPLY_TIMEOUT_MS = 3000
const DRAIN_TIMEOUT_MS = 500
const RETRY_DELAY_MS = 1000
const EMPTY = new Uint8Array(0)

/** `receive` нь хугацаа дуусвал `null`. */
export type UdpSocket = {
  send: (bytes: Uint8Array) => Promise<void>
  receive: (timeoutMs: number) => Promise<Uint8Array | null>
}

export type ZkFailure =
  'unreachable' | 'unstable' | 'passwordProtected' | 'badResponse'

export class ZkError extends Error {
  constructor(readonly reason: ZkFailure) {
    super(`attendance device: ${reason}`)
  }
}

/** 0–1. Шинэ холболтоор дахин уншвал буцаж 0 болно. */
export type ProgressListener = (ratio: number) => void

export type ZkSnapshot = { users: ZkUser[]; punches: ZkPunch[] }

type Session = { socket: UdpSocket; sessionId: number; replyId: number }

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function receivePacket(session: Session): Promise<ZkPacket | null> {
  const bytes = await session.socket.receive(REPLY_TIMEOUT_MS)
  return bytes ? decodePacket(bytes) : null
}

async function exchange(
  session: Session,
  command: number,
  data: Uint8Array,
): Promise<ZkPacket | null> {
  await session.socket.send(encodePacket({ ...session, command, data }))
  const reply = await receivePacket(session)
  if (reply) session.replyId = reply.replyId
  return reply
}

/** Хуучин холболтын хоцорсон хариу шинэ CONNECT-ийнхтэй холилдохгүйн тулд. */
async function drain(socket: UdpSocket): Promise<void> {
  while (await socket.receive(DRAIN_TIMEOUT_MS)) {
    // Зориуд хаяж байна.
  }
}

/** Дотоод дохио: энэ холболтыг орхиж, шинээр эхэлнэ (`readSnapshot`). */
class PacketLost extends Error {}

async function request(
  session: Session,
  command: number,
  data: Uint8Array = EMPTY,
): Promise<ZkPacket> {
  const reply = await exchange(session, command, data)
  if (!reply) throw new PacketLost()
  const accepted: number[] = [COMMAND.ok, COMMAND.data, COMMAND.prepareData]
  if (!accepted.includes(reply.command)) throw new ZkError('badResponse')
  return reply
}

async function connect(socket: UdpSocket): Promise<Session> {
  for (let count = 0; count < ATTEMPTS; count += 1) {
    const session: Session = {
      socket,
      sessionId: 0,
      replyId: INITIAL_REPLY_ID,
    }
    try {
      let reply = await exchange(session, COMMAND.connect, EMPTY)
      session.sessionId = reply?.sessionId ?? 0
      // Нууц үггүй төхөөрөмж ч эхлээд "нэвтэр" гэж хариулдаг.
      if (reply?.command === COMMAND.unauthorized) {
        const key = defaultCommKey(session.sessionId)
        reply = await exchange(session, COMMAND.auth, key)
        if (reply?.command === COMMAND.unauthorized)
          throw new ZkError('passwordProtected')
      }
      if (reply?.command === COMMAND.ok) return session
    } catch (error) {
      if (error instanceof ZkError) throw error
      // iOS локал сүлжээний зөвшөөрөл асууж байх хооронд `send` унадаг.
      await delay(RETRY_DELAY_MS)
    }
  }
  throw new ZkError('unreachable')
}

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const joined = new Uint8Array(
    parts.reduce((total, part) => total + part.length, 0),
  )
  let offset = 0
  for (const part of parts) {
    joined.set(part, offset)
    offset += part.length
  }
  return joined
}

/** Нэг хэсэг: PREPARE_DATA → DATA × n → OK. Урт зөрвөл пакет алдагдсан. */
async function readChunk(
  session: Session,
  start: number,
  size: number,
): Promise<Uint8Array> {
  const range = new Uint8Array(8)
  viewOf(range).setInt32(0, start, true)
  viewOf(range).setInt32(4, size, true)

  const first = await request(session, COMMAND.readBuffer, range)
  const parts: Uint8Array[] = []
  if (first.command === COMMAND.data) {
    parts.push(first.data)
  } else {
    let packet = await receivePacket(session)
    while (packet?.command === COMMAND.data) {
      parts.push(packet.data)
      packet = await receivePacket(session)
    }
  }

  const chunk = concat(parts)
  if (chunk.length !== size) throw new PacketLost()
  return chunk
}

async function readTable(
  session: Session,
  command: number,
  table: number,
  onProgress?: ProgressListener,
): Promise<Uint8Array> {
  const query = new Uint8Array(11)
  const view = viewOf(query)
  view.setInt8(0, 1)
  view.setInt16(1, command, true)
  view.setInt32(3, table, true)

  const reply = await request(session, COMMAND.prepareBuffer, query)
  if (reply.command === COMMAND.data) return reply.data
  if (reply.data.length < 5) throw new ZkError('badResponse')

  const size = viewOf(reply.data).getUint32(1, true)
  if (size > MAX_TABLE_SIZE) throw new ZkError('badResponse')

  const chunks: Uint8Array[] = []
  for (let start = 0; start < size; start += CHUNK_SIZE) {
    onProgress?.(start / size)
    chunks.push(
      await readChunk(session, start, Math.min(CHUNK_SIZE, size - start)),
    )
  }
  await request(session, COMMAND.freeData)
  return concat(chunks)
}

async function readCounts(
  session: Session,
): Promise<{ users: number; punches: number }> {
  const { data } = await request(session, COMMAND.sizes)
  if (data.length < 80) throw new ZkError('badResponse')
  const view = viewOf(data)
  return { users: view.getInt32(16, true), punches: view.getInt32(32, true) }
}

async function readSession(
  session: Session,
  onProgress?: ProgressListener,
): Promise<ZkSnapshot> {
  const counts = await readCounts(session)
  const users = parseUsers(
    await readTable(session, COMMAND.users, USER_TABLE),
    counts.users,
  )
  const punches =
    counts.punches === 0
      ? []
      : parsePunches(
          await readTable(session, COMMAND.attendanceLog, 0, onProgress),
          counts.punches,
          users,
        )
  if (looksCorrupted(punches)) throw new PacketLost()

  return { users: users.map(({ userId, name }) => ({ userId, name })), punches }
}

/**
 * Хэрэглэгч ба бүх бүртгэлийг уншина. `disable_device` дуудахгүй: утас
 * дундуур нь салбал төхөөрөмж түгжээтэй үлдэж, ажилтнууд бүртгүүлж чадахгүй.
 *
 * 🔴 Пакет алдагдвал тэр хэсгийг БИШ, холболтыг шинээр эхлүүлнэ: iFace702-S
 * нэг холболтод дахин уншихад зөв урттай, буруу байт буцаадаг.
 */
export async function readSnapshot(
  socket: UdpSocket,
  onProgress?: ProgressListener,
): Promise<ZkSnapshot> {
  for (let count = 0; count < ATTEMPTS; count += 1) {
    const session = await connect(socket)
    try {
      return await readSession(session, onProgress)
    } catch (error) {
      if (!(error instanceof PacketLost)) throw error
    } finally {
      // Хариуг хүлээхгүй: салж чадаагүй нь уншсан өгөгдлийг хүчингүй болгохгүй.
      await socket
        .send(encodePacket({ ...session, command: COMMAND.exit, data: EMPTY }))
        .catch(() => {})
    }
    await drain(socket)
  }
  throw new ZkError('unstable')
}
