/**
 * ZKTeco төхөөрөмжийн UDP пакет: `<command, checksum, session, reply>` дөрвөн
 * little-endian u16 + өгөгдөл. pyzk-ийн `base.py`-тай байтаар ижил.
 */
const HEADER_SIZE = 8
const U16_MAX = 0xffff

/** Эхний CONNECT-ийн өмнөх reply дугаар — нэмэгдэхэд 0 болж эргэнэ. */
export const INITIAL_REPLY_ID = U16_MAX - 1

export type ZkPacket = {
  command: number
  sessionId: number
  replyId: number
  data: Uint8Array
}

export function viewOf(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
}

const KEY_MASK = [0x5a, 0x4b, 0x53, 0x4f] as const // "ZKSO"
const KEY_TICKS = 50

/**
 * Нууц үггүй (`0`) төхөөрөмжийн нэвтрэлтийн түлхүүр — pyzk-ийн
 * `make_commkey(0, session)`. Гурав дахь байт нь зориуд `KEY_TICKS`.
 */
export function defaultCommKey(sessionId: number): Uint8Array {
  const high = (sessionId >> 8) & 0xff
  return Uint8Array.of(
    KEY_MASK[2] ^ KEY_TICKS,
    KEY_MASK[3] ^ KEY_TICKS,
    KEY_TICKS,
    high ^ KEY_MASK[1] ^ KEY_TICKS,
  )
}

function checksum(bytes: Uint8Array): number {
  let sum = 0
  for (let index = 0; index < bytes.length; index += 2) {
    sum += (bytes[index] ?? 0) + ((bytes[index + 1] ?? 0) << 8)
    if (sum > U16_MAX) sum -= U16_MAX
  }
  const inverted = U16_MAX - 1 - sum
  return inverted < 0 ? inverted + U16_MAX : inverted
}

export function encodePacket({
  command,
  sessionId,
  replyId,
  data,
}: ZkPacket): Uint8Array {
  const bytes = new Uint8Array(HEADER_SIZE + data.length)
  const view = viewOf(bytes)
  view.setUint16(0, command, true)
  view.setUint16(4, sessionId, true)
  view.setUint16(6, replyId, true)
  bytes.set(data, HEADER_SIZE)

  // ⚠️ Checksum нь ӨМНӨХ reply дугаараар бодогдож, пакетад дараагийнх нь
  // явна. Алдаа биш — ZK SDK ийм, төхөөрөмж үүнийг хүлээдэг.
  view.setUint16(2, checksum(bytes), true)
  view.setUint16(6, (replyId + 1) % U16_MAX, true)
  return bytes
}

export function decodePacket(bytes: Uint8Array): ZkPacket | null {
  if (bytes.length < HEADER_SIZE) return null
  const view = viewOf(bytes)
  return {
    command: view.getUint16(0, true),
    sessionId: view.getUint16(4, true),
    replyId: view.getUint16(6, true),
    data: bytes.subarray(HEADER_SIZE),
  }
}
