// NTAG 424 DNA host side for writes: EV2First session, CommMode.Full secure messaging,
// ChangeFileSettings and ChangeKey. Port of scripts/nfc-station/protocol.ts, byte for byte;
// CoreTests replays the ntag424 section of the shared vector file (AN12196 Tables 14, 18, 25, 26).
// [A] AN12196 rev 2.0, [D] NT4H2421Gx data sheet rev 3.0. No CoreNFC import; nothing here
// talks to a card. The app does not call these yet: writes wait for both reviews and the owner's go.
import Foundation
import zlib

public enum NtagFile {
    /// [A] §5.11 Table 20 p33 publishes this form for E105; E104 follows the same rule ([D] §10.9.1 p77).
    public static let selectNdefFile: [UInt8] = [0x00, 0xA4, 0x00, 0x0C, 0x02, 0xE1, 0x04, 0x00]
    public static let ndefFileNo: UInt8 = 0x02

    /// [D] §10.9.3 p80-81: ISOUpdateBinary at offset 0, no Le.
    public static func updateBinary(_ data: [UInt8]) throws -> [UInt8] {
        guard (1...255).contains(data.count) else { throw NFCCoreError.badLength("ISOUpdateBinary takes 1-255 bytes") }
        return [0x00, 0xD6, 0x00, 0x00, UInt8(data.count)] + data
    }

    /// [D] §10.9.2 p79-80: ISOReadBinary at offset 0.
    public static func readBinary(length: Int) throws -> [UInt8] {
        guard (1...255).contains(length) else { throw NFCCoreError.badLength("ISOReadBinary takes 1-255 bytes") }
        return [0x00, 0xB0, 0x00, 0x00, UInt8(length)]
    }
}

/// [D] §9.1.9 p27-28 and [A] p4: bytes 1, 3, ..., 15 of the 16-byte CMAC.
public func truncateMac(_ full: [UInt8]) -> [UInt8] {
    stride(from: 1, to: 16, by: 2).map { full[$0] }
}

/// [D] §9.1.4 p24: ISO/IEC 9797-1 method 2; aligned input gains a full padding block.
public func padM2(_ data: [UInt8]) -> [UInt8] {
    var out = data + [0x80]
    while out.count % 16 != 0 { out.append(0) }
    return out
}

/// [D] §8.4 Table 16 p17: wrapped native command, Le always 00.
public func wrapNative(ins: UInt8, body: [UInt8] = []) throws -> [UInt8] {
    guard body.count <= 255 else { throw NFCCoreError.badLength("Lc is at most 255") }
    return body.isEmpty ? [0x90, ins, 0x00, 0x00, 0x00] : [0x90, ins, 0x00, 0x00, UInt8(body.count)] + body + [0x00]
}

/// [D] §9.1.7 p27: label || 0001 0080 || RndA[15..14] || (RndA[13..8] ^ RndB[15..10]) || RndB[9..0] || RndA[7..0].
public func sessionVector(label: UInt16, rndA: [UInt8], rndB: [UInt8]) -> [UInt8] {
    let mixed = (0..<6).map { rndA[2 + $0] ^ rndB[$0] }
    return [UInt8(label >> 8), UInt8(label & 0xFF), 0x00, 0x01, 0x00, 0x80]
        + Array(rndA[0..<2]) + mixed + Array(rndB[6..<16]) + Array(rndA[8..<16])
}

func littleEndian16(_ value: Int) -> [UInt8] { [UInt8(value & 0xFF), UInt8((value >> 8) & 0xFF)] }

/// [D] §9.1.4 p24, ECB confirmed by [A] Table 28 p42: IV = E(K, label || TI || CmdCtr(LE) || 8x00).
func messageIV(encKey: [UInt8], label: UInt16, ti: [UInt8], ctr: Int) throws -> [UInt8] {
    try aesEncryptBlock(encKey, [UInt8(label >> 8), UInt8(label & 0xFF)] + ti + littleEndian16(ctr) + [UInt8](repeating: 0, count: 8))
}

public enum SecureMessagingError: Error, Equatable {
    case sessionEnded
    case cardRefused(UInt16)
    case responseMac
    case counterExhausted
}

/// One authenticated session. [D] §9.1.8-9.1.9: MAC input is Cmd || CmdCtr(LE) || TI || header || ciphertext;
/// the response MAC uses CmdCtr+1. The counter advances only on a verified 9100; anything else ends the session.
public final class NtagSession {
    public let ti: [UInt8]
    public let encKey: [UInt8]
    public let macKey: [UInt8]
    public private(set) var cmdCtr: Int
    private var ended = false

    public init(ti: [UInt8], encKey: [UInt8], macKey: [UInt8], cmdCtr: Int = 0) {
        self.ti = ti
        self.encKey = encKey
        self.macKey = macKey
        self.cmdCtr = cmdCtr
    }

    func mac(_ input: [UInt8]) throws -> [UInt8] { truncateMac(try aesCmac(key: macKey, message: input)) }

    /// CommMode.Full: E(K, IVc, data || 80 00..), then MACt over Cmd, CmdCtr, TI, header and ciphertext.
    public func fullCommand(ins: UInt8, header: [UInt8], plain: [UInt8]) throws -> [UInt8] {
        guard !ended else { throw SecureMessagingError.sessionEnded }
        guard cmdCtr < 0xFFFF else { throw SecureMessagingError.counterExhausted }
        let iv = try messageIV(encKey: encKey, label: 0xA55A, ti: ti, ctr: cmdCtr)
        let ciphertext = try aesBlockCrypt(key: encKey, input: padM2(plain), encrypt: true, cbcIV: iv)
        let macT = try mac([ins] + littleEndian16(cmdCtr) + ti + header + ciphertext)
        return try wrapNative(ins: ins, body: header + ciphertext + macT)
    }

    /// CommMode.MAC command with no data ([A] §4.3 Table 7 p20): header || MACt over Cmd, CmdCtr, TI, header.
    public func macCommand(ins: UInt8, header: [UInt8]) throws -> [UInt8] {
        guard !ended else { throw SecureMessagingError.sessionEnded }
        return try wrapNative(ins: ins, body: header + (try mac([ins] + littleEndian16(cmdCtr) + ti + header)))
    }

    /// A CommMode.MAC answer: data || MACt over 00 || CmdCtr+1 || TI || data. Returns the data.
    public func acceptDataResponse(data answer: [UInt8], sw: UInt16) throws -> [UInt8] {
        guard !ended else { throw SecureMessagingError.sessionEnded }
        guard sw == Ntag424.swNativeOK, answer.count >= 8 else {
            ended = true
            throw sw == Ntag424.swNativeOK ? SecureMessagingError.responseMac : SecureMessagingError.cardRefused(sw)
        }
        let data = Array(answer.prefix(answer.count - 8))
        let expected = try mac([0x00] + littleEndian16(cmdCtr + 1) + ti + data)
        guard zip(answer.suffix(8), expected).reduce(UInt8(0), { $0 | ($1.0 ^ $1.1) }) == 0 else {
            ended = true
            throw SecureMessagingError.responseMac
        }
        cmdCtr += 1
        return data
    }

    /// Accepts a 9100 answer whose data is MACt over 00 || CmdCtr+1 || TI. `endsSession` is only for
    /// ChangeKey of the session's own key: [A] Table 26 step 18 p39 answers a bare 9100.
    public func acceptResponse(data: [UInt8], sw: UInt16, endsSession: Bool = false) throws {
        guard !ended else { throw SecureMessagingError.sessionEnded }
        guard sw == Ntag424.swNativeOK else {
            ended = true
            throw SecureMessagingError.cardRefused(sw)
        }
        if endsSession {
            ended = true
            guard data.isEmpty else { throw SecureMessagingError.responseMac }
            return
        }
        let expected = try mac([0x00] + littleEndian16(cmdCtr + 1) + ti)
        // Fold every byte difference before deciding, so the compare time doesn't depend on where they differ.
        guard data.count == 8, zip(data, expected).reduce(UInt8(0), { $0 | ($1.0 ^ $1.1) }) == 0 else {
            ended = true
            throw SecureMessagingError.responseMac
        }
        cmdCtr += 1
    }
}

/// Finishes AuthenticateEV2First: checks the card's proof and derives the session keys
/// (SesAuthENCKey = CMAC(K, SV1), SesAuthMACKey = CMAC(K, SV2)). Nil on a wrong proof.
public func ev2FirstSession(key: [UInt8], encryptedRndB: [UInt8], rndA: [UInt8], response: [UInt8]) throws -> NtagSession? {
    // Same length rules as protocol.ts ev2FirstPart2/ev2FirstFinish: anything else is no session, never an index fault.
    guard key.count == 16, encryptedRndB.count == 16, rndA.count == 16, response.count == 32 else { return nil }
    guard let ti = try ev2FirstVerify(key: key, rndA: rndA, response: response) else { return nil }
    let rndB = try aesBlockCrypt(key: key, input: encryptedRndB, encrypt: false, cbcIV: [UInt8](repeating: 0, count: 16))
    return NtagSession(
        ti: ti,
        encKey: try aesCmac(key: key, message: sessionVector(label: 0xA55A, rndA: rndA, rndB: rndB)),
        macKey: try aesCmac(key: key, message: sessionVector(label: 0x5AA5, rndA: rndA, rndB: rndB))
    )
}

public struct SdmProfile {
    /// Access nibbles ([D] Table 6 p11): 0-4 key number, 0xE free, 0xF never.
    public let read, write, readWrite, change: UInt8
    public let metaRead, fileRead, ctrRet: UInt8
    public let piccDataOffset, macInputOffset, macOffset: Int

    /// Same profile as STATION_SDM_PROFILE in scripts/nfc-station/provision.ts.
    public static let station = SdmProfile(
        read: 0xE, write: 0, readWrite: 0, change: 0, metaRead: 1, fileRead: 2, ctrRet: 0,
        piccDataOffset: piccOffset, macInputOffset: piccOffset, macOffset: sdmMacOffset
    )
}

func accessNibbles(_ hi: UInt8, _ b: UInt8, _ c: UInt8, _ lo: UInt8) throws -> [UInt8] {
    guard [hi, b, c, lo].allSatisfy({ $0 <= 0xF }) else { throw NFCCoreError.layout("access nibble") }
    return [(c << 4) | lo, (hi << 4) | b] // value hi.b.c.lo, sent LSB first ([D] §8.3 p16)
}

func offset3(_ value: Int) throws -> [UInt8] {
    guard (0...0xFFFFFF).contains(value) else { throw NFCCoreError.layout("file offset") }
    return [UInt8(value & 0xFF), UInt8((value >> 8) & 0xFF), UInt8((value >> 16) & 0xFF)]
}

/// SDM with encrypted PICCData (UID + counter) and a MAC over a file range; field order per
/// [D] §10.7.1 Table 69 p65-67, the same shape as [A] Table 18 p31.
public func sdmFileSettings(_ p: SdmProfile) throws -> [UInt8] {
    guard p.metaRead <= 4, p.fileRead <= 4 else { throw NFCCoreError.layout("this profile needs keyed meta-read and file-read") }
    guard p.macInputOffset <= p.macOffset else { throw NFCCoreError.layout("MAC input must start at or before the MAC") }
    return [0x40] + (try accessNibbles(p.read, p.write, p.readWrite, p.change)) + [0xC1]
        + (try accessNibbles(p.metaRead, p.fileRead, 0xF, p.ctrRet))
        + (try offset3(p.piccDataOffset)) + (try offset3(p.macInputOffset)) + (try offset3(p.macOffset))
}

/// GetFileSettings in CommMode.MAC ([A] §4.3 Table 7 p20): command F5, CmdHeader = FileNo.
public func getFileSettings(_ session: NtagSession, fileNo: UInt8) throws -> [UInt8] {
    try session.macCommand(ins: 0xF5, header: [fileNo])
}

/// File 02h as it leaves the factory, as GetFileSettings returns it (protocol.ts FACTORY_FILE02_SETTINGS).
public let factoryFile02Settings: [UInt8] = [0x00, 0x00, 0xE0, 0xEE, 0x00, 0x01, 0x00]

/// GetFileSettings' answer once `settings` is applied to file 02h: the size sits after the rights.
public func file02SettingsAnswer(_ settings: [UInt8]) -> [UInt8] {
    [0x00] + Array(settings[0..<3]) + [0x00, 0x01, 0x00] + Array(settings[3...])
}

/// [A] §5.9 Table 18: command 5F, CmdHeader = FileNo.
public func changeFileSettings(_ session: NtagSession, fileNo: UInt8, settings: [UInt8]) throws -> [UInt8] {
    try session.fullCommand(ins: 0x5F, header: [fileNo], plain: settings)
}

/// CRC32 as NTAG 424 DNA sends it: the complement of IEEE CRC-32, little-endian ([A] Table 25: 789DFADC).
public func ntagCrc32(_ data: [UInt8]) -> [UInt8] {
    let value = ~UInt32(crc32(0, data, uInt(data.count)))
    return [UInt8(value & 0xFF), UInt8((value >> 8) & 0xFF), UInt8((value >> 16) & 0xFF), UInt8(value >> 24)]
}

/// ChangeKey of the session's own key: NewKey || KeyVer, no CRC ([D] Table 63 p62; [A] Table 26).
public func changeAuthKey(_ session: NtagSession, keyNo: UInt8, newKey: [UInt8], keyVersion: UInt8) throws -> [UInt8] {
    guard newKey.count == 16 else { throw NFCCoreError.badLength("AES-128 key") }
    return try session.fullCommand(ins: 0xC4, header: [keyNo], plain: newKey + [keyVersion])
}

/// ChangeKey for keys 1-4 from their factory value only: (NewKey ^ 0) || KeyVer || CRC32(NewKey)
/// ([D] Table 63; [A] Table 25 pins every byte). Non-factory recovery is not here: no published vector.
public func changeFactoryKey(_ session: NtagSession, keyNo: UInt8, newKey: [UInt8], keyVersion: UInt8) throws -> [UInt8] {
    guard (1...4).contains(keyNo) else { throw NFCCoreError.layout("keys 1-4 only") }
    guard newKey.count == 16 else { throw NFCCoreError.badLength("AES-128 key") }
    return try session.fullCommand(ins: 0xC4, header: [keyNo], plain: newKey + [keyVersion] + ntagCrc32(newKey))
}
