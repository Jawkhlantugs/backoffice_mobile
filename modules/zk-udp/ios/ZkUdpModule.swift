import Darwin
import ExpoModulesCore

private let maxPacketSize = 65_535
private let receiveBufferSize: Int32 = 1 << 20

public class ZkUdpModule: Module {
  // `recv` хүлээх хугацаандаа thread-ээ барьдаг — бусад модулийн дарааллыг
  // саатуулахгүйн тулд өөрийн queue дээр.
  private let queue = DispatchQueue(label: "com.xmeta.zkudp")
  private var sockets = Set<Int32>()

  public func definition() -> ModuleDefinition {
    Name("ZkUdp")

    AsyncFunction("open") { (host: String, port: Int) -> Int in
      try self.open(host: host, port: port)
    }.runOnQueue(queue)

    AsyncFunction("send") { (id: Int, data: Data) in
      let descriptor = try self.descriptor(id)
      let sent = data.withUnsafeBytes { Darwin.send(descriptor, $0.baseAddress, $0.count, 0) }
      if sent != data.count { throw SocketException("send", errno) }
    }.runOnQueue(queue)

    // Хугацаа дуусвал `nil` — UDP дээр алдаа биш, пакет алдагдсан гэсэн үг.
    AsyncFunction("receive") { (id: Int, timeoutMs: Int) -> Data? in
      try self.receive(descriptor: self.descriptor(id), timeoutMs: timeoutMs)
    }.runOnQueue(queue)

    AsyncFunction("close") { (id: Int) in
      if let descriptor = self.sockets.remove(Int32(id)) { Darwin.close(descriptor) }
    }.runOnQueue(queue)

    OnDestroy {
      self.queue.sync {
        self.sockets.forEach { Darwin.close($0) }
        self.sockets.removeAll()
      }
    }
  }

  private func descriptor(_ id: Int) throws -> Int32 {
    guard let descriptor = Int32(exactly: id), sockets.contains(descriptor) else {
      throw SocketException("lookup", EBADF)
    }
    return descriptor
  }

  private func open(host: String, port: Int) throws -> Int {
    guard let port = UInt16(exactly: port) else { throw SocketException("address", EINVAL) }
    var address = sockaddr_in()
    address.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
    address.sin_family = sa_family_t(AF_INET)
    address.sin_port = port.bigEndian
    guard inet_pton(AF_INET, host, &address.sin_addr) == 1 else {
      throw SocketException("address", EINVAL)
    }

    let descriptor = socket(AF_INET, SOCK_DGRAM, 0)
    guard descriptor >= 0 else { throw SocketException("socket", errno) }
    var size = receiveBufferSize
    setsockopt(descriptor, SOL_SOCKET, SO_RCVBUF, &size, socklen_t(MemoryLayout<Int32>.size))

    // `connect`-лэсэн UDP socket зөвхөн энэ хаягаас ирсэн пакетыг өгнө.
    let connected = withUnsafePointer(to: &address) {
      $0.withMemoryRebound(to: sockaddr.self, capacity: 1) {
        Darwin.connect(descriptor, $0, socklen_t(MemoryLayout<sockaddr_in>.size))
      }
    }
    guard connected == 0 else {
      let code = errno
      Darwin.close(descriptor)
      throw SocketException("connect", code)
    }
    sockets.insert(descriptor)
    return Int(descriptor)
  }

  private func receive(descriptor: Int32, timeoutMs: Int) throws -> Data? {
    let wait = max(timeoutMs, 1)
    var timeout = timeval(tv_sec: wait / 1000, tv_usec: Int32((wait % 1000) * 1000))
    setsockopt(descriptor, SOL_SOCKET, SO_RCVTIMEO, &timeout, socklen_t(MemoryLayout<timeval>.size))

    var buffer = [UInt8](repeating: 0, count: maxPacketSize)
    let count = recv(descriptor, &buffer, buffer.count, 0)
    if count >= 0 { return Data(buffer[0..<count]) }
    if errno == EAGAIN || errno == EWOULDBLOCK { return nil }
    throw SocketException("receive", errno)
  }
}

private final class SocketException: Exception, @unchecked Sendable {
  private let detail: String

  init(_ step: String, _ code: Int32) {
    detail = "UDP \(step): \(String(cString: strerror(code)))"
    super.init()
  }

  override var reason: String { detail }
}
