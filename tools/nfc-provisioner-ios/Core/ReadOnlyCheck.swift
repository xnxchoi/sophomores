// Read-only station check: APDU bytes, GetVersion parsing and the
// AuthenticateEV2First exchange. Nothing here changes a card: select, GetVersion
// and authentication are reads. No CoreNFC import, so the CoreTests runner
// checks these bytes on macOS against the AN12196 examples (Tables 9, 12, 14).
import Foundation

public enum Ntag424 {
    /// NDEF application DF name (data sheet §8.2.2). Also listed in Info.plist
    /// under the iso7816 select identifiers, which iOS needs to report the tag.
    public static let applicationDFName: [UInt8] = [0xD2, 0x76, 0x00, 0x00, 0x85, 0x01, 0x01]
    /// ISOSelectFile by DF name, no FCI (AN12196 Table 9).
    public static let selectApplication: [UInt8] = [0x00, 0xA4, 0x04, 0x0C, 0x07] + applicationDFName + [0x00]
    /// Wrapped native GetVersion and the additional-frame request (AN12196 Table 12).
    public static let getVersion: [UInt8] = [0x90, 0x60, 0x00, 0x00, 0x00]
    public static let additionalFrame: [UInt8] = [0x90, 0xAF, 0x00, 0x00, 0x00]
    /// Factory key value for all five application keys.
    public static let factoryKey = [UInt8](repeating: 0, count: 16)

    public static let swOK: UInt16 = 0x9000
    public static let swNativeOK: UInt16 = 0x9100
    public static let swMoreFrames: UInt16 = 0x91AF
    public static let swAuthError: UInt16 = 0x91AE
    public static let swAuthDelay: UInt16 = 0x91AD

    /// AuthenticateEV2First part 1: KeyNo, LenCap 00 (no PCDcap2), Le 00.
    public static func authenticateEV2FirstPart1(keyNo: UInt8) -> [UInt8] {
        [0x90, 0x71, 0x00, 0x00, 0x02, keyNo, 0x00, 0x00]
    }
}

public struct TagVersion: Equatable {
    public let hardware: [UInt8]
    public let software: [UInt8]
    public let production: [UInt8]

    public var uid: [UInt8] { Array(production.prefix(7)) }
    /// NXP vendor, NTAG hardware type, hardware major version 30h (NTAG 424 DNA family).
    public var isNtag424DNA: Bool { hardware[0] == 0x04 && hardware[1] == 0x04 && hardware[3] == 0x30 }
    public var softwareVersion: String { "\(software[3]).\(software[4])" }
}

/// Parses the three GetVersion frames: 7 hardware bytes, 7 software bytes,
/// 14 production bytes (15 with the optional FabKeyID).
public func parseTagVersion(_ frames: [[UInt8]]) throws -> TagVersion {
    guard frames.count == 3, frames[0].count == 7, frames[1].count == 7, (14...15).contains(frames[2].count) else {
        throw NFCCoreError.badLength("GetVersion returned an unexpected frame layout")
    }
    return TagVersion(hardware: frames[0], software: frames[1], production: frames[2])
}

func rotateLeftOne(_ bytes: [UInt8]) -> [UInt8] {
    Array(bytes.dropFirst()) + [bytes[0]]
}

public struct EV2FirstPart2 {
    public let apdu: [UInt8]
    public let rndA: [UInt8]
}

/// Builds AuthenticateEV2First part 2 from the card's encrypted RndB: decrypt
/// RndB, send E(K, RndA || RndB<<<8). AES-CBC with a zero IV, no padding.
public func ev2FirstPart2(key: [UInt8], encryptedRndB: [UInt8], rndA: [UInt8]) throws -> EV2FirstPart2 {
    guard encryptedRndB.count == 16, rndA.count == 16 else { throw NFCCoreError.badLength("RndA and RndB are 16 bytes") }
    let zeroIV = [UInt8](repeating: 0, count: 16)
    let rndB = try aesBlockCrypt(key: key, input: encryptedRndB, encrypt: false, cbcIV: zeroIV)
    let body = try aesBlockCrypt(key: key, input: rndA + rotateLeftOne(rndB), encrypt: true, cbcIV: zeroIV)
    return EV2FirstPart2(apdu: [0x90, 0xAF, 0x00, 0x00, 0x20] + body + [0x00], rndA: rndA)
}

/// Checks the card's part 2 answer: E(K, TI || RndA<<<8 || PDcap2 || PCDcap2).
/// Returns TI when the card proved it holds the same key; nil otherwise.
public func ev2FirstVerify(key: [UInt8], rndA: [UInt8], response: [UInt8]) throws -> [UInt8]? {
    guard key.count == 16, rndA.count == 16, response.count == 32 else { return nil }
    let plain = try aesBlockCrypt(key: key, input: response, encrypt: false, cbcIV: [UInt8](repeating: 0, count: 16))
    guard Array(plain[4..<20]) == rotateLeftOne(rndA) else { return nil }
    return Array(plain[0..<4])
}

public enum KeyCheck: Equatable {
    case factoryDefault
    case notDefault
    case authDelay
    case unexpected(UInt16)
}

public struct ReadOnlyReport: Equatable {
    public let version: TagVersion
    public let key0: KeyCheck
}

/// Transport for one APDU: returns response data and the two status bytes as one word.
public typealias SendAPDU = ([UInt8]) async throws -> (data: [UInt8], sw: UInt16)

public enum ReadOnlyCheckError: Error, Equatable {
    case status(step: String, sw: UInt16)
    case layout(String)
}

/// The whole read-only check: select, GetVersion, then try key 0 with the factory
/// value. Sends no write command. A failed authentication changes no key or file.
public func runReadOnlyCheck(send: SendAPDU, randomA: () throws -> [UInt8]) async throws -> ReadOnlyReport {
    let select = try await send(Ntag424.selectApplication)
    guard select.sw == Ntag424.swOK else { throw ReadOnlyCheckError.status(step: "select", sw: select.sw) }

    var frames: [[UInt8]] = []
    var reply = try await send(Ntag424.getVersion)
    while true {
        frames.append(reply.data)
        if reply.sw == Ntag424.swNativeOK { break }
        guard reply.sw == Ntag424.swMoreFrames, frames.count < 3 else {
            throw ReadOnlyCheckError.status(step: "GetVersion", sw: reply.sw)
        }
        reply = try await send(Ntag424.additionalFrame)
    }
    let version = try parseTagVersion(frames)

    let part1 = try await send(Ntag424.authenticateEV2FirstPart1(keyNo: 0))
    switch part1.sw {
    case Ntag424.swMoreFrames: break
    case Ntag424.swAuthDelay: return ReadOnlyReport(version: version, key0: .authDelay)
    default: return ReadOnlyReport(version: version, key0: .unexpected(part1.sw))
    }
    guard part1.data.count == 16 else { throw ReadOnlyCheckError.layout("RndB length") }
    let part2 = try ev2FirstPart2(key: Ntag424.factoryKey, encryptedRndB: part1.data, rndA: try randomA())
    let answer = try await send(part2.apdu)
    switch answer.sw {
    case Ntag424.swNativeOK:
        let ti = try ev2FirstVerify(key: Ntag424.factoryKey, rndA: part2.rndA, response: answer.data)
        return ReadOnlyReport(version: version, key0: ti == nil ? .notDefault : .factoryDefault)
    case Ntag424.swAuthError: return ReadOnlyReport(version: version, key0: .notDefault)
    default: return ReadOnlyReport(version: version, key0: .unexpected(answer.sw))
    }
}
