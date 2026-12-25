package expo.modules.zkudp

import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.IOException
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetSocketAddress
import java.net.SocketTimeoutException
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.atomic.AtomicInteger
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

private const val MAX_PACKET_SIZE = 65_535
private const val RECEIVE_BUFFER_SIZE = 1 shl 20

class SocketException(step: String, cause: Throwable?) :
  CodedException("UDP $step: ${cause?.message ?: "closed"}", cause)

class ZkUdpModule : Module() {
  private val sockets = ConcurrentHashMap<Int, DatagramSocket>()
  private val nextId = AtomicInteger(1)

  override fun definition() = ModuleDefinition {
    Name("ZkUdp")

    AsyncFunction("open") Coroutine { host: String, port: Int ->
      io("open") {
        val socket = DatagramSocket()
        try {
          socket.receiveBufferSize = RECEIVE_BUFFER_SIZE
          // `connect`-лэсэн UDP socket зөвхөн энэ хаягаас ирсэн пакетыг өгнө.
          socket.connect(InetSocketAddress(host, port))
        } catch (error: Exception) {
          socket.close()
          throw error
        }
        nextId.getAndIncrement().also { sockets[it] = socket }
      }
    }

    AsyncFunction("send") Coroutine { id: Int, data: ByteArray ->
      io("send") { socket(id).send(DatagramPacket(data, data.size)) }
    }

    // Хугацаа дуусвал `null` — UDP дээр алдаа биш, пакет алдагдсан гэсэн үг.
    AsyncFunction("receive") Coroutine { id: Int, timeoutMs: Int ->
      io("receive") { receive(socket(id), timeoutMs) }
    }

    AsyncFunction("close") { id: Int ->
      sockets.remove(id)?.close()
    }

    OnDestroy {
      sockets.values.forEach { it.close() }
      sockets.clear()
    }
  }

  private fun socket(id: Int): DatagramSocket =
    sockets[id] ?: throw SocketException("lookup", null)

  private fun receive(socket: DatagramSocket, timeoutMs: Int): ByteArray? {
    val packet = DatagramPacket(ByteArray(MAX_PACKET_SIZE), MAX_PACKET_SIZE)
    socket.soTimeout = maxOf(timeoutMs, 1)
    return try {
      socket.receive(packet)
      packet.data.copyOf(packet.length)
    } catch (_: SocketTimeoutException) {
      null
    }
  }

  private suspend fun <T> io(step: String, block: () -> T): T =
    withContext(Dispatchers.IO) {
      try {
        block()
      } catch (error: IOException) {
        throw SocketException(step, error)
      } catch (error: IllegalArgumentException) {
        throw SocketException(step, error)
      }
    }
}
