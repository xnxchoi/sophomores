// What the phone station keeps between cards: new card refs, key names, the batch it exports as a
// sealed bundle (sph-nfc-bundle/v1, read by scripts/nfc-key-import.ts and nfc-registry.ts inventory)
// and the per-card journal (scripts/nfc-station/STATION.md). Pure: no Keychain, files or CoreNFC.
import Foundation

public let maxCardsPerBatch = 10 // scripts/nfc-station/bundle.ts MAX_CARDS_PER_BATCH (owner-approved cap of 10)

/// A new public card ref: 16 random bytes, unpadded base64url (22 characters ending in A, Q, g or w).
public func newCardRef() throws -> String {
    let ref = Data(try randomBytes(16)).base64EncodedString()
        .replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    guard isCardRef(ref) else { throw NFCCoreError.layout("card ref") }
    return ref
}

/// Key-file names for a card: KEY_<the ref's 16 bytes in uppercase hex>_META / _FILE (^KEY_[A-Z0-9_]{1,80}$).
public func keyRefNames(cardRef: String) throws -> (meta: String, file: String) {
    var base64 = cardRef.replacingOccurrences(of: "-", with: "+").replacingOccurrences(of: "_", with: "/")
    while base64.count % 4 != 0 { base64 += "=" }
    guard isCardRef(cardRef), let bytes = Data(base64Encoded: base64), bytes.count == 16 else { throw NFCCoreError.layout("card ref") }
    let hex = bytes.map { String(format: "%02X", $0) }.joined()
    return ("KEY_\(hex)_META", "KEY_\(hex)_FILE")
}

/// One card of a batch, with the field names of BundleCard in scripts/nfc-station/bundle.ts.
public struct BatchCard: Codable, Equatable {
    public let ref: String
    public let uidHex: String
    public let epoch: Int
    public let metaKeyRef: String
    public let fileKeyRef: String
    public let metaKeyHex: String
    public let fileKeyHex: String
    public let readbackCounter: Int

    public init(cardRef: String, result: ProvisionResult, epoch: UInt8) throws {
        let names = try keyRefNames(cardRef: cardRef)
        let hex = { (bytes: [UInt8]) in bytes.map { String(format: "%02x", $0) }.joined() }
        ref = cardRef
        uidHex = hex(result.uid)
        self.epoch = Int(epoch)
        metaKeyRef = names.meta
        fileKeyRef = names.file
        metaKeyHex = hex(result.metaKey)
        fileKeyHex = hex(result.fileKey)
        readbackCounter = result.readbackCounter
    }
}

/// The plaintext of a sealed bundle (sealBundle in Bundle.swift encrypts it).
public func bundleJSON(batch: String, cards: [BatchCard]) throws -> Data {
    guard (1...maxCardsPerBatch).contains(cards.count) else { throw NFCCoreError.bundle("a batch holds 1 to 10 cards") }
    struct Plain: Encodable { let format = "sph-nfc-bundle/v1"; let batch: String; let profile = "aes-sun-v1"; let cards: [BatchCard] }
    let encoder = JSONEncoder()
    encoder.outputFormatting = [.sortedKeys]
    return try encoder.encode(Plain(batch: batch, cards: cards))
}

/// One journal line: the recovery inputs for a card (ref, UID, epoch) and the step reached. No key bytes.
public func journalLine(_ entry: JournalEntry, at date: Date) -> Data {
    let fields: [String: Any] = [
        "time": ISO8601DateFormatter().string(from: date), "cardRef": entry.cardRef, "uidHex": entry.uidHex,
        "epoch": Int(entry.epoch), "rootId": entry.rootId, "step": entry.step.rawValue,
    ]
    let line = (try? JSONSerialization.data(withJSONObject: fields, options: [.sortedKeys])) ?? Data()
    return line + Data("\n".utf8)
}

/// The ref and setup-root id the journal holds for a UID (the latest entry), so a stopped card resumes with its
/// own ref, under the same setup key, and never a new one.
public func journalCardRef(uidHex: String, in journal: Data) -> (cardRef: String, rootId: String)? {
    var found: (cardRef: String, rootId: String)?
    for line in journal.split(separator: UInt8(ascii: "\n")) {
        guard let object = try? JSONSerialization.jsonObject(with: Data(line)) as? [String: Any],
              object["uidHex"] as? String == uidHex, let cardRef = object["cardRef"] as? String,
              let rootId = object["rootId"] as? String else { continue }
        found = (cardRef, rootId)
    }
    return found
}

/// The plaintext of a setup-key backup: its format tag and the 16-byte setup key as lowercase hex.
/// It is sealed like a bundle (sealBundle) before it leaves the phone.
public func rootBackupJSON(root: [UInt8]) throws -> Data {
    guard root.count == 16 else { throw NFCCoreError.bundle("setup key must be 16 bytes") }
    let hex = root.map { String(format: "%02x", $0) }.joined()
    return try JSONSerialization.data(withJSONObject: ["format": "sph-nfc-root-backup/v1", "root": hex], options: [.sortedKeys])
}

/// Parses a setup-key backup. Any other shape, format tag, length or non-lowercase-hex text throws, and no partial key is returned.
public func parseRootBackup(_ json: Data) throws -> [UInt8] {
    guard let object = try? JSONSerialization.jsonObject(with: json) as? [String: Any],
          object.count == 2,
          object["format"] as? String == "sph-nfc-root-backup/v1",
          let hex = object["root"] as? String,
          hex.count == 32,
          hex.allSatisfy({ "0123456789abcdef".contains($0) }) else {
        throw NFCCoreError.bundle("setup-key backup rejected")
    }
    var bytes: [UInt8] = []
    var index = hex.startIndex
    while index < hex.endIndex {
        let next = hex.index(index, offsetBy: 2)
        guard let byte = UInt8(hex[index..<next], radix: 16) else { throw NFCCoreError.bundle("setup-key backup rejected") }
        bytes.append(byte)
        index = next
    }
    return bytes
}

/// Splits a journal into its complete lines and an unterminated tail. A tail is what a crash mid-append leaves.
/// Journal lines are written and synced before any card write, so a tail never means a card write happened.
public func splitTornJournalTail(_ journal: Data) -> (complete: Data, torn: Data) {
    guard let last = journal.last, last != UInt8(ascii: "\n") else { return (journal, Data()) }
    let cut = journal.lastIndex(of: UInt8(ascii: "\n")).map { $0 + 1 } ?? 0
    return (Data(journal.prefix(cut)), Data(journal.suffix(from: cut)))
}
