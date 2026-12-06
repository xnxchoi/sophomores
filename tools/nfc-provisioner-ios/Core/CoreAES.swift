// Provisioning core: AES-128 primitives, RFC 4493 CMAC and AN10922 station
// diversification. Pure Swift over CommonCrypto; no CoreNFC import, so it builds
// and tests on macOS with swiftc. Must reproduce scripts/nfc-station/layout.ts
// and src/lib/nfc/station-diversification.ts byte for byte (shared vector file).
import CommonCrypto
import Foundation

public enum NFCCoreError: Error {
    case badLength(String)
    case crypto(Int32)
    case layout(String)
    case bundle(String)
}

public func aesBlockCrypt(key: [UInt8], input: [UInt8], encrypt: Bool, cbcIV: [UInt8]? = nil) throws -> [UInt8] {
    guard key.count == 16 else { throw NFCCoreError.badLength("AES-128 key must be 16 bytes") }
    guard input.count % 16 == 0 else { throw NFCCoreError.badLength("AES input must be whole blocks") }
    var out = [UInt8](repeating: 0, count: input.count + kCCBlockSizeAES128)
    var moved = 0
    let op = CCOperation(encrypt ? kCCEncrypt : kCCDecrypt)
    let options = CCOptions(cbcIV == nil ? kCCOptionECBMode : 0)
    let status = CCCrypt(op, CCAlgorithm(kCCAlgorithmAES), options, key, 16, cbcIV, input, input.count, &out, out.count, &moved)
    guard status == kCCSuccess else { throw NFCCoreError.crypto(status) }
    return Array(out[0..<moved])
}

public func aesEncryptBlock(_ key: [UInt8], _ block: [UInt8]) throws -> [UInt8] {
    try aesBlockCrypt(key: key, input: block, encrypt: true)
}

/// Same rule as the Node doubleBlock: left shift, reduce with 0x87 when the top bit was set.
public func gfDouble(_ block: [UInt8]) -> [UInt8] {
    var out = [UInt8](repeating: 0, count: 16)
    for i in 0..<16 {
        let carry: UInt8 = i < 15 ? (block[i + 1] >> 7) : 0
        out[i] = (block[i] << 1) | carry
    }
    if block[0] >> 7 == 1 { out[15] ^= 0x87 }
    return out
}

func xorBytes(_ a: [UInt8], _ b: [UInt8]) -> [UInt8] {
    zip(a, b).map { $0 ^ $1 }
}

/// RFC 4493 AES-128-CMAC, full 16-byte tag.
public func aesCmac(key: [UInt8], message: [UInt8]) throws -> [UInt8] {
    let zero = [UInt8](repeating: 0, count: 16)
    let l = try aesEncryptBlock(key, zero)
    let k1 = gfDouble(l)
    let k2 = gfDouble(k1)
    let blocks = max(1, (message.count + 15) / 16)
    let lastStart = (blocks - 1) * 16
    let complete = message.count > 0 && message.count % 16 == 0
    var last = Array(message[lastStart..<message.count])
    if complete {
        last = xorBytes(last, k1)
    } else {
        last.append(0x80)
        last += [UInt8](repeating: 0, count: 16 - last.count)
        last = xorBytes(last, k2)
    }
    var x = zero
    for i in 0..<(blocks - 1) {
        x = try aesEncryptBlock(key, xorBytes(x, Array(message[(i * 16)..<((i + 1) * 16)])))
    }
    return try aesEncryptBlock(key, xorBytes(x, last))
}

/// AN10922 section 2.2 AES-128 diversification. Mirrors diversifyStationAes128Key.
public func diversifyStationKey(root: [UInt8], input: [UInt8]) throws -> [UInt8] {
    guard root.count == 16, input.count >= 1, input.count <= 31 else {
        throw NFCCoreError.badLength("AN10922 needs a 16-byte root and 1 to 31 input bytes")
    }
    let message: [UInt8] = [0x01] + input
    if input.count > 15 { return try aesCmac(key: root, message: message) }
    var padded = message + [0x80]
    padded += [UInt8](repeating: 0, count: 32 - padded.count)
    let k2 = gfDouble(gfDouble(try aesEncryptBlock(root, [UInt8](repeating: 0, count: 16))))
    let finalBlock = xorBytes(Array(padded[16..<32]), k2)
    let first = try aesEncryptBlock(root, Array(padded[0..<16]))
    return try aesEncryptBlock(root, xorBytes(first, finalBlock))
}
