// file 02h template, key-input and station key derivation. Mirrors
// scripts/nfc-station/layout.ts exactly; the shared vector file is the contract.
import Foundation

public let file02hLength = 107
public let piccOffset = 53
public let sdmMacOffset = 91
public let stationKeyLabel: [UInt8] = Array("SPH-NFC/v1".utf8)

public func isCardRef(_ ref: String) -> Bool {
    let bytes = Array(ref.utf8)
    guard bytes.count == 22 else { return false }
    let alphabet = Set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_".utf8)
    guard bytes.prefix(21).allSatisfy({ alphabet.contains($0) }) else { return false }
    return [UInt8(ascii: "A"), UInt8(ascii: "Q"), UInt8(ascii: "g"), UInt8(ascii: "w")].contains(bytes[21])
}

public func buildFile02h(cardRef: String) throws -> [UInt8] {
    guard isCardRef(cardRef) else { throw NFCCoreError.layout("card ref must be 22-character unpadded base64url") }
    let uri = Array("sophomores.co/nfc/\(cardRef)?picc=\(String(repeating: "0", count: 32))&cmac=\(String(repeating: "0", count: 16))".utf8)
    let payload: [UInt8] = [0x04] + uri
    let record: [UInt8] = [0xD1, 0x01, UInt8(payload.count), 0x55] + payload
    let nlen: [UInt8] = [UInt8(record.count >> 8), UInt8(record.count & 0xFF)]
    let file = nlen + record
    guard file.count == file02hLength else { throw NFCCoreError.layout("file 02h length drift") }
    guard Array(file[0..<7]) == [0x00, 0x69, 0xD1, 0x01, 0x65, 0x55, 0x04] else { throw NFCCoreError.layout("header drift") }
    return file
}

public func stationKeyInput(uid: [UInt8], slot: UInt8, epoch: UInt8) throws -> [UInt8] {
    guard uid.count == 7 else { throw NFCCoreError.badLength("NTAG 424 DNA UID is 7 bytes") }
    guard epoch >= 1 else { throw NFCCoreError.layout("epoch is 1..255") }
    return stationKeyLabel + [slot, epoch] + uid
}

public func deriveCardKey(root: [UInt8], uid: [UInt8], slot: UInt8, epoch: UInt8) throws -> [UInt8] {
    try diversifyStationKey(root: root, input: try stationKeyInput(uid: uid, slot: slot, epoch: epoch))
}
